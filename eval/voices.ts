/**
 * Checks each language live, end to end: speaks every clerk line, turns the speech back into text, and matches it.
 *   npm run eval:voices -- mr ta     checks the named languages, or all of them if none is named
 * Passes when at least 80% of the lines have the right card in the top two, and no wrong card is shown as certain.
 */
import cardData from '@/data/cards.json'
import { speak } from '@/lib/ai/speak'
import { transcribe } from '@/lib/ai/transcribe'
import { loadWords, phrases } from '@/lib/i18n'
import { LANGUAGES, isLoaded, type Lang } from '@/lib/langs'
import { matchLine } from '@/lib/match'
import { Card } from '@/lib/types'

const cards = Card.array().parse(cardData.cards)
const PARALLEL = 5
/** Stays under the matcher's limit of 60 calls a minute. */
const BATCH_MS = 5500

async function check(card: Card, lang: Lang) {
  const line = phrases(lang).own(card.clerkLine)
  const sound = await speak(line, lang)
  const heard = await transcribe(new Blob([new Uint8Array(sound)], { type: 'audio/mpeg' }))
  const result = await matchLine(heard, card.errand)
  const shown = result.kind === 'one' ? [result.cardId] : result.kind === 'two' ? result.cardIds : [result.kind]
  return { id: card.id, line, heard, kind: result.kind, shown, right: shown.includes(card.id) }
}

const asked = process.argv.slice(2)
let passed = true
for (const { id, name } of LANGUAGES.filter(({ id }) => isLoaded(id) && (asked.length === 0 || asked.includes(id)))) {
  await loadWords(id)
  const results: Awaited<ReturnType<typeof check>>[] = []
  for (let i = 0; i < cards.length; i += PARALLEL) {
    const pause = new Promise(done => setTimeout(done, BATCH_MS))
    results.push(...await Promise.all(cards.slice(i, i + PARALLEL).map(card => check(card, id))))
    await pause
  }
  const right = results.filter(r => r.right).length
  const wrongAsCertain = results.filter(r => r.kind === 'one' && !r.right).length
  for (const r of results.filter(r => !r.right)) {
    console.log(`MISS  ${id}/${r.id}: "${r.line}" heard as "${r.heard}", got ${r.kind}: ${r.shown.join(', ')}`)
  }
  console.log(`${name}: ${right}/${results.length} right, ${wrongAsCertain} wrong shown as certain`)
  passed &&= right >= results.length * 0.8 && wrongAsCertain === 0
}
console.log(passed ? 'PASS' : 'FAIL')
process.exitCode = passed ? 0 : 1
