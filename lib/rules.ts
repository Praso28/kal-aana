import cardData from '@/data/cards.json'
import source from '@/data/paragraphs.json'
import { Card, type ErrandId } from './types'

const cards = Card.array().parse(cardData.cards)

/** Cards for one errand. A release build shows only cards a person has checked against RBI's page. */
export function getCards(errand: ErrandId, opts: { release?: boolean } = {}): Card[] {
  return cards.filter(c => c.errand === errand && (!opts.release || c.checkedBy))
}

export function getCard(id: string): Card | undefined {
  return cards.find(c => c.id === id)
}

export function sourceUrl(card: Card): string {
  return source.sources[card.paragraph[0] as keyof typeof source.sources].url
}

/** A clause is checked only when a person has checked every card that quotes it. */
export function isClauseChecked(clause: string): boolean {
  const quoting = cards.filter(c => c.clause === clause)
  return quoting.length > 0 && quoting.every(c => c.checkedBy)
}
