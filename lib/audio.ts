import type { Card, Case } from './types'

/** Names the saved audio for a card's sentence. A card with no sentence for relatives uses the main one. */
export function audioName(card: Card, speaker: Case['speaker']): string {
  return `${card.id}-${speaker === 'relative' && card.say.relative ? 'relative' : 'self'}`
}
