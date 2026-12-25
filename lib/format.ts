import type { Key } from './i18n'
import type { Card } from './types'

const DOCUMENT = { C: 'Business Conduct Directions, 2025', K: 'Know Your Customer Directions, 2025' }

/** "C210" becomes "Para 210, RBI Business Conduct Directions, 2025". */
export function clauseLabel(card: Pick<Card, 'clause'>): string {
  const doc = DOCUMENT[card.clause[0] as keyof typeof DOCUMENT]
  return `Para ${card.clause.slice(1)}, RBI ${doc}`
}

/** ["C204", "C210"] becomes "RBI Business Conduct Directions, 2025, para 204, 210". */
export function clauseSummary(clauses: string[]): string {
  return Object.entries(DOCUMENT).flatMap(([key, title]) => {
    const paragraphs = clauses.filter(c => c[0] === key).map(c => c.slice(1))
    return paragraphs.length > 0 ? [`RBI ${title}, para ${paragraphs.join(', ')}`] : []
  }).join('; ')
}

/** "2026-12-25" becomes "25 December 2026". */
export function longDate(date: string): string {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}

export const NOT_SURE: Key =
  'Pakka nahi pata. Please unse poochhiye: kaunsa document chahiye, aur kis rule se? Likh kar maang lijiye.'

/** Shown in place of a list of errands when nobody has checked any rule yet. */
export const NOTHING_READY: Key = 'Abhi koi kaam taiyaar nahi hai. Rule jaanche ja rahe hain.'

export const release = process.env.NEXT_PUBLIC_RELEASE === '1'

/** Shown wherever a rule has not yet been checked by a person against RBI's page. */
export const UNCHECKED: Key = 'Namoona: ye rule abhi kisi ne jaancha nahi hai'
