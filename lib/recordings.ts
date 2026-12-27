import type { Lang } from './langs'
import type { Card } from './types'

type Lines = Record<string, { spoken: string }>

/** Names of recordings that are missing, or were made from words that have since changed. */
export function outdated(lines: Lines, recorded: Record<string, string>, exists: (name: string) => boolean): string[] {
  return Object.keys(lines).filter(name => recorded[name] !== lines[name].spoken || !exists(name))
}

/** Hindi and Hinglish share the recordings at the top of public/audio. Every other language has its own folder. */
export const audioFolder = (lang: Lang): string => (lang === 'hi' || lang === 'hinglish' ? '' : `${lang}/`)

/** What a language's recordings say, which is exactly what its screens show. Hindi's are in data/spoken.json. */
export function linesFor(lang: Lang, cards: Card[], words: Record<string, string>): Lines {
  return Object.fromEntries(cards.flatMap(({ id, say }) =>
    Object.entries(say).flatMap(([who, sentence]) =>
      sentence === null ? [] : [[`${audioFolder(lang)}${id}-${who}`, { spoken: words[sentence] }]])))
}
