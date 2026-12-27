/**
 * Makes the recordings in public/audio, and notes in data/recorded.json what each one says.
 * Hindi is read from data/spoken.json, and every other language from its file in data/lang.
 *   npm run audio                          makes those that are missing or out of date
 *   npm run audio -- claim-branch-self     remakes the named ones, such as mr/claim-branch-self
 */
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import cardData from '../data/cards.json'
import spoken from '../data/spoken.json'
import { speak } from '../lib/ai/speak'
import { LANGUAGES, isLoaded, type Lang } from '../lib/langs'
import { linesFor, outdated } from '../lib/recordings'
import { Card } from '../lib/types'

const AT_ONCE = 4

const folder = new URL('../public/audio/', import.meta.url)
const recordFile = new URL('../data/recorded.json', import.meta.url)
const file = (name: string) => new URL(`${name}.mp3`, folder)
const readJson = (url: URL): Record<string, string> => JSON.parse(readFileSync(url, 'utf8'))

const cards = Card.array().parse(cardData.cards)
const lines: Record<string, { spoken: string; lang: Lang }> = {}
for (const [name, { spoken: text }] of Object.entries(spoken)) lines[name] = { spoken: text, lang: 'hi' }
for (const { id } of LANGUAGES) {
  if (!isLoaded(id)) continue
  const words = readJson(new URL(`../data/lang/${id}.json`, import.meta.url))
  for (const [name, line] of Object.entries(linesFor(id, cards, words))) lines[name] = { ...line, lang: id }
  await mkdir(new URL(`${id}/`, folder), { recursive: true })
}

const recorded = readJson(recordFile)
const asked = process.argv.slice(2)
const unknown = asked.filter(name => !(name in lines))
if (unknown.length > 0) throw new Error(`No such line: ${unknown.join(', ')}`)
const names = asked.length > 0 ? asked : outdated(lines, recorded, name => existsSync(file(name)))

let made = 0
async function work(queue: string[]) {
  for (let name = queue.shift(); name; name = queue.shift()) {
    const { spoken: text, lang } = lines[name]
    const audio = await speak(text, lang)
    await writeFile(file(name), audio)
    recorded[name] = text
    made++
    console.log(`${name}.mp3  ${Math.round(audio.length / 1024)} KB`)
  }
}
const queue = [...names]
const results = await Promise.allSettled(Array.from({ length: AT_ONCE }, () => work(queue)))
// Saved even after a failure, so a run that stops halfway picks up where it left off.
await writeFile(recordFile, JSON.stringify(recorded, Object.keys(lines).filter(name => name in recorded), 2) + '\n')
console.log(`${made} made`)
const failure = results.find(result => result.status === 'rejected')
if (failure) throw failure.reason
