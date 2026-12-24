import type { Card } from './types'

const DOCUMENT = { C: 'Business Conduct Directions, 2025', K: 'Know Your Customer Directions, 2025' }

/** "C210" becomes "Para 210, RBI Business Conduct Directions, 2025". */
export function clauseLabel(card: Card): string {
  const doc = DOCUMENT[card.clause[0] as keyof typeof DOCUMENT]
  return `Para ${card.clause.slice(1)}, RBI ${doc}`
}

export const NOT_SURE =
  'Pakka nahi pata. Kripya unse poochhiye: kaunsa document chahiye, aur kis niyam se? Likh kar maang lijiye.'

export const release = process.env.NEXT_PUBLIC_RELEASE === '1'
