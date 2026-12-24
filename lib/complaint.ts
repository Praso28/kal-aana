import { isConversion } from './eligibility'
import { clauseLabel, longDate } from './format'
import { BLANK, printedFields, type LetterFields } from './letter'
import { getCard, isClauseChecked } from './rules'
import type { Card, Case, ErrandId, Visit } from './types'

export type ComplaintReason = 'overdue' | 'refused' | 'no-receipt'

/** Why the user may want to complain now, or null. `today` is "YYYY-MM-DD", which sorts by date. */
export function complaintReason(c: Case, today: string): ComplaintReason | null {
  const visit = c.visits.at(-1)
  if (!visit || c.status === 'done' || c.complaintSentOn) return null
  if (c.due && today > c.due.date) return 'overdue'
  return visit.outcome === 'refused' || visit.outcome === 'no-receipt' ? visit.outcome : null
}

const REQUEST: Partial<Record<ErrandId, string>> = {
  dormant: 'activate my inoperative account',
  kyc: 'update my KYC',
  'zero-balance': 'open a Basic Savings Bank Deposit (BSBD) account for me',
  'late-parent': 'settle my claim as the registered nominee',
}

const OUTCOME: Record<Visit['outcome'], string> = {
  accepted: 'The branch accepted my papers.',
  'papers-missing': 'The branch asked for more papers.',
  'no-receipt': 'The branch did not give me an acknowledgement.',
  refused: 'The branch refused my request.',
}

/** A rule number in the user's or a model's words. Only a checked card may put one in a complaint. */
const RULE_NUMBER = new RegExp(
  '(?:\\b(?:para(?:graph)?|clause|section|article|rule|niyam|circular|dhara|act)\\b|पैरा(?:ग्राफ)?|नियम|धारा|सर्कुलर|परिपत्र)' +
  '\\W{0,4}(?:(?:no|number|sankhya)\\b\\W{0,4})?[a-z]?\\p{Nd}|\\bRBI/\\p{Nd}',
  'iu',
)

/** Drops whole sentences that carry a rule number. "no. 999" stays one sentence, so it is caught. */
function withoutRuleNumbers(text: string): string {
  return text
    .replace(/([.!?।])\s+(?!\p{Nd})/gu, '$1\n')
    .split('\n')
    .filter(sentence => !RULE_NUMBER.test(sentence))
    .join(' ')
    .trim()
}

const quoteRule = (card: Card) => `${clauseLabel(card)}, says: "${card.quote}".`

function deadlineCard(c: Case): Card | undefined {
  if (c.errand === 'dormant') return getCard('dormant-slow')
  if (c.errand === 'late-parent') return getCard('claim-when')
  return isConversion(c) ? getCard('zero-convert') : undefined
}

/** A complaint for the user to read, change and send themselves. Every rule in it comes from a card. */
export function renderComplaint(
  c: Case, v: Visit, fields: LetterFields, today: string, opts: { release?: boolean } = {},
): string {
  const usable = (card: Card | undefined) =>
    card && (!opts.release || isClauseChecked(card.clause)) ? card : undefined
  const printed = printedFields(c, fields)
  const request = isConversion(c) ? 'convert my savings account to a BSBD account' : REQUEST[c.errand]
  if (!request) throw new Error(`No complaint text for ${c.errand}`)

  const note = withoutRuleNumbers(v.heard)
  const refusalCard = v.cardId ? usable(getCard(v.cardId)) : undefined
  const overdue = c.due && today > c.due.date ? c.due : null
  const timeCard = overdue?.kind === 'rbi' ? usable(deadlineCard(c)) : undefined
  const holidays = c.errand === 'dormant' ? ' Bank holidays are not counted in this date.' : ''

  const paragraphs = [
    `To: The Branch Manager\n${printed.bank}, ${printed.branch} branch\nDate: ${longDate(today)}`,
    `Subject: Complaint about my request to ${request}`,
    `On ${longDate(v.date)} I visited your branch and asked you to ${request}. ${OUTCOME[v.outcome]}`,
    note && `What happened, in my words: ${note}`,
    refusalCard && quoteRule(refusalCard),
    overdue && `I expected this to be finished by ${longDate(overdue.date)}.${holidays} It is still pending.`,
    timeCard && timeCard !== refusalCard && quoteRule(timeCard),
    `Please ${request}, or tell me in writing what is still needed and why. Please also give me a complaint number and the date you received this complaint.`,
    `Thank you.\nName: ${printed.name}\nAccount ending: ${printed.accountEnding}\nPhone: ${BLANK}`,
  ]
  return paragraphs.filter(Boolean).join('\n\n')
}
