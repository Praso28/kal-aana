/**
 * Makes the saved audio in public/audio from data/spoken.json.
 *   npm run audio                          makes the files that are missing
 *   npm run audio -- claim-branch-self     remakes the named ones
 */
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import spoken from '../data/spoken.json'
import { speak } from '../lib/ai/speak'

const folder = new URL('../public/audio/', import.meta.url)
const file = (name: string) => new URL(`${name}.mp3`, folder)

const lines: Record<string, { spoken: string }> = spoken
const asked = process.argv.slice(2)
const unknown = asked.filter(name => !(name in lines))
if (unknown.length > 0) throw new Error(`Not in data/spoken.json: ${unknown.join(', ')}`)
const names = asked.length > 0 ? asked : Object.keys(lines).filter(name => !existsSync(file(name)))

await mkdir(folder, { recursive: true })
for (const name of names) {
  const audio = await speak(lines[name].spoken)
  await writeFile(file(name), audio)
  console.log(`${name}.mp3  ${Math.round(audio.length / 1024)} KB`)
}
console.log(`${names.length} made`)
