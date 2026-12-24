import cardData from '@/data/cards.json'
import source from '@/data/paragraphs.json'
import { Card, type Answers, type ErrandId } from './types'

const cards = Card.array().parse(cardData.cards)

type Options = {
  /** Only cards a person has checked against RBI's page. */
  release?: boolean
  /** Only cards whose sentence is true for someone who gave these answers. */
  answers?: Answers
}

export function getCards(errand: ErrandId, { release, answers }: Options = {}): Card[] {
  return cards.filter(c =>
    c.errand === errand &&
    (!release || c.checkedBy) &&
    (!answers || Object.entries(c.needs ?? {}).every(([check, answer]) => answers[check] === answer)))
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
