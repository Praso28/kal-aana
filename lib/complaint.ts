import { papersAreLost } from './dates'
import { isConversion } from './eligibility'
import { clauseLabel, longDate } from './format'
import { phrases, type Key, type Phrases } from './i18n'
import { BLANK, branchLines, printedFields, type LetterFields } from './letter'
import { getCard, isClauseChecked } from './rules'
import type { Card, Case, ErrandId, Visit } from './types'

export type ComplaintReason = 'overdue' | 'refused' | 'no-receipt' | 'unsettled'

/** Why the user may want to complain now, or null. `today` is "YYYY-MM-DD", which sorts by date. */
export function complaintReason(c: Case, today: string): ComplaintReason | null {
  const visit = c.visits.at(-1)
  if (!visit || c.status === 'done') return null
  // The branch gets at least a day before the complaint goes over its head.
  if (c.complaintSentOn) return today > c.complaintSentOn ? 'unsettled' : null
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

type Rule = Pick<Card, 'clause' | 'quote'>
type Options = { release?: boolean }

const quoteRule = (rule: Rule) => `${clauseLabel(rule)}, says: "${rule.quote}"${rule.quote.endsWith('.') ? '' : '.'}`

/** The time limit behind an RBI due date. Lost property papers rest on two: 30 days, then 30 more. */
function deadlineRules(c: Case): Rule[] {
  const card = (id: string): Rule[] => {
    const found = getCard(id)
    return found ? [{ clause: found.clause, quote: found.deadlineQuote ?? found.quote }] : []
  }
  if (c.errand === 'dormant') return card('dormant-slow')
  if (c.errand === 'late-parent') return card('claim-when')
  if (c.errand === 'property-papers') return [...card('papers-slow'), ...(papersAreLost(c) ? card('papers-lost') : [])]
  return isConversion(c) ? card('zero-convert') : []
}

const missedDate = (c: Case, today: string) => (c.due && today > c.due.date ? c.due : null)

/** The rules a complaint may quote: the one the clerk went against, and the time limit that has passed. */
function quotedRules(c: Case, v: Visit, today: string, opts: Options): { refusal: Rule[]; deadline: Rule[] } {
  const usable = (rule: Rule) => !opts.release || isClauseChecked(rule.clause)
  const turnedAway = v.outcome === 'refused' || v.outcome === 'no-receipt'
  const card = turnedAway && v.cardId ? getCard(v.cardId) : undefined
  const refusal = card ? [card].filter(usable) : []
  const deadline = missedDate(c, today)?.kind === 'rbi' ? deadlineRules(c).filter(usable) : []
  return { refusal, deadline: deadline.filter(rule => !refusal.some(r => r.quote === rule.quote)) }
}

/**
 * A complaint for the user to read, change and send themselves. It goes to the branch first. Once that one is sent,
 * the next goes to the bank's complaints office. The rules it quotes come only from cards.
 */
export function renderComplaint(
  c: Case, v: Visit, fields: LetterFields, today: string, opts: Options = {},
): string {
  const printed = printedFields(c, fields)
  const request = requestText(c)
  const sent = c.complaintSentOn

  const { refusal, deadline } = quotedRules(c, v, today, opts)
  const overdue = missedDate(c, today)
  const holidays = c.errand === 'dormant' ? ' Bank holidays are not counted in this date.' : ''

  const paragraphs = [
    sent
      ? `To: The Customer Complaints Office\n${printed.bank}\nDate: ${longDate(today)}`
      : `To: The Branch Manager\n${branchLines(printed)}\nDate: ${longDate(today)}`,
    `Subject: ${sent ? 'Unsettled complaint' : 'Complaint'} about my request to ${request}`,
    sent && `This is about:\n${branchLines(printed)}`,
    sent && `On ${longDate(sent)} I sent the branch a written complaint. It has not been settled.`,
    `On ${longDate(v.date)} I visited ${sent ? 'the branch and asked it' : 'your branch and asked you'} to ${request}. ${OUTCOME[v.outcome]}`,
    v.heard && `What happened, in my words: ${v.heard}`,
    ...refusal.map(quoteRule),
    overdue && `I expected this to be finished by ${longDate(overdue.date)}.${holidays} It is still pending.`,
    ...deadline.map(quoteRule),
    `Please ${request}, or tell me in writing what is still needed and why. Please also give me a complaint number and the date you received this complaint.`,
    `Thank you.\nName: ${printed.name}\nAccount ending: ${printed.accountEnding}\nPhone: ${BLANK}`,
  ]
  return paragraphs.filter(Boolean).join('\n\n')
}

const OUTCOME_MEANING: Record<Visit['outcome'], Key> = {
  accepted: 'Aap {date} ko branch gaye the aur branch ne papers le liye.',
  'papers-missing': 'Aap {date} ko branch gaye the aur branch ne aur papers maange.',
  'no-receipt': 'Aap {date} ko branch gaye the aur branch ne receipt nahi di.',
  refused: 'Aap {date} ko branch gaye the aur branch ne mana kar diya.',
}

/** What the English complaint says, in the user's own language. */
export function explainComplaint(
  c: Case, v: Visit, today: string, opts: Options = {}, { t, date }: Phrases = phrases('hinglish'),
): string[] {
  const { refusal, deadline } = quotedRules(c, v, today, opts)
  const paragraphs = [...new Set([...refusal, ...deadline].map(rule => rule.clause.slice(1)))]
  const lines = [
    c.complaintSentOn && t('Branch ko {date} ko complaint bheji thi, aur baat abhi nahi bani.', { date: date(c.complaintSentOn) }),
    t(OUTCOME_MEANING[v.outcome], { date: date(v.date) }),
    v.heard && t('Aapki likhi baat jaisi hai waisi hi shaamil hai.'),
    missedDate(c, today) && t('Kaam ki date nikal gayi hai aur kaam abhi baaki hai.'),
    paragraphs.length > 0 && t('RBI ke rule ke shabd diye gaye hain: para {paragraphs}.', { paragraphs: paragraphs.join(', ') }),
    t('Aap kaam poora karne, ya likh kar reason batane, aur complaint number dene ko keh rahe hain.'),
  ]
  return lines.filter(line => typeof line === 'string').filter(Boolean)
}
