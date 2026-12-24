/**
 * Makes the recordings in public/audio from data/spoken.json, and notes in data/recorded.json what each one says.
 *   npm run audio                          makes those that are missing or out of date
 *   npm run audio -- claim-branch-self     remakes the named ones
 */
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import spoken from '../data/spoken.json'
import { speak } from '../lib/ai/speak'
import { outdated } from '../lib/recordings'

const folder = new URL('../public/audio/', import.meta.url)
const recordFile = new URL('../data/recorded.json', import.meta.url)
const file = (name: string) => new URL(`${name}.mp3`, folder)

const lines: Record<string, { spoken: string }> = spoken
const recorded: Record<string, string> = JSON.parse(readFileSync(recordFile, 'utf8'))
const asked = process.argv.slice(2)
const unknown = asked.filter(name => !(name in lines))
if (unknown.length > 0) throw new Error(`Not in data/spoken.json: ${unknown.join(', ')}`)
const names = asked.length > 0 ? asked : outdated(lines, recorded, name => existsSync(file(name)))

await mkdir(folder, { recursive: true })
for (const name of names) {
  const text = lines[name].spoken
  const audio = await speak(text)
  await writeFile(file(name), audio)
  recorded[name] = text
  // Saved after each one, so a run that stops halfway picks up where it left off.
  await writeFile(recordFile, JSON.stringify(recorded, null, 2) + '\n')
  console.log(`${name}.mp3  ${Math.round(audio.length / 1024)} KB`)
}
console.log(`${names.length} made`)
