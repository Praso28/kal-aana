import type { Phrases } from './i18n'
import { audioFolder } from './recordings'
import type { Card, Case } from './types'

const usesRelative = (card: Card, speaker: Case['speaker']) => speaker === 'relative' && card.say.relative !== null

/** Names the saved audio for a card's sentence. A card with no sentence for relatives uses the main one. */
export function audioName(card: Card, speaker: Case['speaker']): string {
  return `${card.id}-${usesRelative(card, speaker) ? 'relative' : 'self'}`
}

/** A short mark that changes whenever the words do. */
function fingerprint(words: string): string {
  let hash = 0
  for (const char of words) hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  return hash.toString(36)
}

/** Reworded sentences get a new address, so a phone never plays an old saved recording for new words. */
export function audioUrl(card: Card, speaker: Case['speaker'], { lang, own }: Pick<Phrases, 'lang' | 'own'>): string {
  const words = usesRelative(card, speaker) ? card.say.relative! : card.say.self
  const folder = audioFolder(lang)
  // The shared recordings are marked by the card's own sentence, so Hindi and Hinglish use one address.
  return `/audio/${folder}${audioName(card, speaker)}.mp3?v=${fingerprint(folder ? own(words) : words)}`
}
