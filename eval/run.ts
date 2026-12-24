/**
 * Scores live matching against labelled lines. Run with: npm run eval
 * Card wording is tuned only on tuning-lines.json: npm run eval -- eval/tuning-lines.json
 * Passes when at least 80% of in-scope lines have the right card in the top two,
 * and no wrong card is ever shown as certain.
 */
import { readFileSync } from 'node:fs'
import { z } from 'zod'
import { matchLine } from '@/lib/match'
import { ErrandId } from '@/lib/types'

/** `expect` is a card id, "none", or "errand:<id>" when the line belongs to another errand. */
const Line = z.object({ line: z.string(), errand: ErrandId, expect: z.string() })
const lines = Line.array().parse(JSON.parse(readFileSync(process.argv[2] ?? 'eval/lines.json', 'utf8')))
const PARALLEL = 5
const MAX_PER_MINUTE = 55

async function score({ line, errand, expect }: z.infer<typeof Line>) {
  const start = performance.now()
  const result = await matchLine(line, errand)
  const ms = performance.now() - start
  const shown =
    result.kind === 'one' ? [result.cardId]
    : result.kind === 'two' ? result.cardIds
    : result.kind === 'switch' ? [`errand:${result.to}`]
    : ['none']
  return { line, errand, expect, kind: result.kind, shown, ms, right: shown.includes(expect) }
}

const results: Awaited<ReturnType<typeof score>>[] = []
for (let i = 0; i < lines.length; i += PARALLEL) {
  if (i > 0 && i % MAX_PER_MINUTE === 0) await new Promise(done => setTimeout(done, 60_000))
  results.push(...await Promise.all(lines.slice(i, i + PARALLEL).map(score)))
}

const unavailable = results.filter(r => r.kind === 'unavailable')
const inScope = results.filter(r => r.expect !== 'none' && !r.expect.startsWith('errand:'))
const outOfScope = results.filter(r => r.expect === 'none')
const wrongAsCertain = results.filter(r => r.kind === 'one' && !r.right)
const found = inScope.filter(r => r.right).length
const times = results.map(r => r.ms).sort((a, b) => a - b)

for (const r of results.filter(r => !r.right)) {
  console.log(`MISS  [${r.errand}] "${r.line}" expected ${r.expect}, got ${r.kind}: ${r.shown.join(', ')}`)
}
console.log(`\nRight card in top two: ${found}/${inScope.length}`)
console.log(`Correctly unsure:      ${outOfScope.filter(r => r.right).length}/${outOfScope.length}`)
console.log(`Wrong card as certain: ${wrongAsCertain.length}`)
console.log(`Unavailable:           ${unavailable.length}`)
console.log(`Median time:           ${Math.round(times[Math.floor(times.length / 2)])} ms`)

const passed = unavailable.length === 0 && wrongAsCertain.length === 0 && found >= inScope.length * 0.8
console.log(passed ? 'PASS' : 'FAIL')
process.exitCode = passed ? 0 : 1
