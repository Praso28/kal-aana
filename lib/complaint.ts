import { papersAreLost } from './dates'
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

const REQUEST: Record<ErrandId, string> = {
  dormant: 'activate my inoperative account',
  kyc: 'update my KYC',
  'zero-balance': 'open a Basic Savings Bank Deposit (BSBD) account for me',
  'property-papers': 'release my original property documents',
  'parent-cant-come': 'allow a withdrawal for an account holder who cannot come to the branch',
  'late-parent': 'settle my claim as the registered nominee',
}

function requestText(c: Case): string {
  if (isConversion(c)) return 'convert my savings account to a BSBD account'
  if (c.errand === 'parent-cant-come' && c.answers.chequeBookOnly === 'yes') {
    return 'issue a cheque book to an account holder who cannot come to the branch'
  }
  return REQUEST[c.errand]
}

const OUTCOME: Record<Visit['outcome'], string> = {
  accepted: 'The branch accepted my papers.',
  'papers-missing': 'The branch asked for more papers.',
  'no-receipt': 'The branch did not give me an acknowledgement.',
  refused: 'The branch refused my request.',
}

const quoteRule = (card: Card) => `${clauseLabel(card)}, says: "${card.quote}".`

function deadlineCard(c: Case): Card | undefined {
  if (c.errand === 'dormant') return getCard('dormant-slow')
  if (c.errand === 'late-parent') return getCard('claim-when')
  if (c.errand === 'property-papers') return getCard(papersAreLost(c) ? 'papers-lost' : 'papers-slow')
  return isConversion(c) ? getCard('zero-convert') : undefined
}

/** A complaint for the user to read, change and send themselves. The rules it quotes come only from cards. */
export function renderComplaint(
  c: Case, v: Visit, fields: LetterFields, today: string, opts: { release?: boolean } = {},
): string {
  const usable = (card: Card | undefined) =>
    card && (!opts.release || isClauseChecked(card.clause)) ? card : undefined
  const printed = printedFields(c, fields)
  const request = requestText(c)

  const turnedAway = v.outcome === 'refused' || v.outcome === 'no-receipt'
  const refusalCard = turnedAway && v.cardId ? usable(getCard(v.cardId)) : undefined
  const overdue = c.due && today > c.due.date ? c.due : null
  const timeCard = overdue?.kind === 'rbi' ? usable(deadlineCard(c)) : undefined
  const holidays = c.errand === 'dormant' ? ' Bank holidays are not counted in this date.' : ''

  const paragraphs = [
    `To: The Branch Manager\n${printed.bank}, ${printed.branch} branch\nDate: ${longDate(today)}`,
    `Subject: Complaint about my request to ${request}`,
    `On ${longDate(v.date)} I visited your branch and asked you to ${request}. ${OUTCOME[v.outcome]}`,
    v.heard && `What happened, in my words: ${v.heard}`,
    refusalCard && quoteRule(refusalCard),
    overdue && `I expected this to be finished by ${longDate(overdue.date)}.${holidays} It is still pending.`,
    timeCard && timeCard !== refusalCard && quoteRule(timeCard),
    `Please ${request}, or tell me in writing what is still needed and why. Please also give me a complaint number and the date you received this complaint.`,
    `Thank you.\nName: ${printed.name}\nAccount ending: ${printed.accountEnding}\nPhone: ${BLANK}`,
  ]
  return paragraphs.filter(Boolean).join('\n\n')
}

const OUTCOME_MEANING: Record<Visit['outcome'], string> = {
  accepted: 'branch ne kaagaz le liye',
  'papers-missing': 'branch ne aur kaagaz maange',
  'no-receipt': 'branch ne receipt nahi di',
  refused: 'branch ne mana kar diya',
}

/** What the complaint says, in Hinglish. */
export function explainComplaint(c: Case, v: Visit, today: string): string[] {
  return [
    `Aap ${longDate(v.date)} ko branch gaye the aur ${OUTCOME_MEANING[v.outcome]}.`,
    ...(c.due && today > c.due.date ? ['Kaam ki tareekh nikal gayi hai aur kaam abhi baaki hai.'] : []),
    'Aap kaam poora karne, ya likh kar kaaran batane, aur complaint number dene ko keh rahe hain.',
  ]
}
