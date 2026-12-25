import { z } from 'zod'
import letterData from '@/data/letters.json'
import { isConversion } from './eligibility'
import { clauseLabel, clauseSummary, longDate } from './format'
import { isClauseChecked } from './rules'
import type { Case } from './types'

const Letter = z.object({
  id: z.string(),
  subject: z.string(),
  /** `meaning` says the same in Hinglish, for someone who can't read what they are signing. */
  opening: z.array(z.object({ text: z.string(), meaning: z.string() })),
  short: z.string(),
  enclosures: z.array(z.string()),
  requests: z.array(z.object({ text: z.string(), short: z.string(), meaning: z.string(), clauses: z.array(z.string()).min(1) })),
})
type Letter = z.infer<typeof Letter>

const letters = Letter.array().parse(letterData.letters)

const oneLine = z.string().transform(s => s.replace(/\s+/g, ' ').trim())

/** Typed by the user and used only on the phone. Empty fields print as blanks to fill by hand. */
export const LetterFields = z.object({
  name: oneLine,
  branch: oneLine,
  /** Only the last digits, so a full account number never enters the app. */
  accountEnding: z.string().regex(/^\d{0,4}$/),
  address: oneLine.optional(),
  /** Known only when the branch came from the list. */
  ifsc: oneLine.optional(),
  /** Overrides the case's bank name. */
  bank: oneLine.optional(),
  holderName: oneLine.optional(),
  diedOn: z.union([z.iso.date(), z.literal('')]).optional(),
})
export type LetterFields = z.input<typeof LetterFields>

const blank = (width: number) => '_'.repeat(width)
export const BLANK = blank(24)
const SHORT_BLANK = blank(14)

function letterId(c: Case): string {
  if (isConversion(c)) return 'zero-balance-convert'
  if (c.errand === 'parent-cant-come') {
    if (c.answers.chequeBookOnly === 'yes') return 'parent-cheque-book'
    return c.answers.noThumb === 'yes' ? 'parent-mark' : 'parent-cant-come'
  }
  if (c.errand === 'kyc' && c.answers.addressChanged === 'yes') return 'kyc-address'
  return c.errand
}

function getLetter(c: Case): Letter {
  const id = letterId(c)
  const letter = letters.find(l => l.id === id)
  if (!letter) throw new Error(`No letter for ${id}`)
  return letter
}

type Options = { release?: boolean }

/** A release build drops any request whose rule nobody has checked yet. */
const letterRequests = (letter: Letter, { release }: Options) =>
  letter.requests.filter(r => !release || r.clauses.every(isClauseChecked))

/** The clauses this case's letter relies on. Empty when the letter would have nothing to ask for. */
export function letterClauses(c: Case, opts: Options = {}): string[] {
  return letterRequests(getLetter(c), opts).flatMap(r => r.clauses)
}

/** What a letter or complaint prints for each field: the typed value, or a blank. */
export function printedFields(c: Case, fields: LetterFields) {
  const f = LetterFields.parse(fields)
  return {
    name: f.name || BLANK,
    bank: f.bank || c.bank || SHORT_BLANK,
    branch: f.branch || SHORT_BLANK,
    address: f.address ?? '',
    ifsc: f.ifsc ?? '',
    accountEnding: f.accountEnding || blank(6),
    holderName: f.holderName || BLANK,
    diedOn: f.diedOn ? longDate(f.diedOn) : SHORT_BLANK,
  }
}

/** The branch as a letter addresses it, with its full address when that is known. */
export function branchLines({ bank, branch, address, ifsc }: ReturnType<typeof printedFields>): string {
  return [`${bank}, ${branch} branch`, address, ifsc && `IFSC: ${ifsc}`].filter(Boolean).join('\n')
}

const bullets = (items: string[]) => items.map(item => `[ ] ${item}`).join('\n')

export function renderLetter(
  c: Case, fields: LetterFields, opts: Options = {},
): { full: string; short: string; meaning: string[] } {
  const letter = getLetter(c)
  const printed = printedFields(c, fields)
  const fill = (text: string) =>
    text.replace(/\{(\w+)\}/g, (_, key: string) => {
      if (!(key in printed)) throw new Error(`Unknown placeholder {${key}} in letter ${letter.id}`)
      return printed[key as keyof typeof printed]
    })
  const requests = letterRequests(letter, opts)
  const askedFor = c.tasks.filter(t => t.id.startsWith('missing-')).map(t => t.label)

  const full = [
    `To: The Branch Manager\n${branchLines(printed)}\nDate: ${SHORT_BLANK}`,
    `Subject: ${fill(letter.subject)}`,
    ...letter.opening.map(o => fill(o.text)),
    `I enclose:\n${bullets([...letter.enclosures, ...askedFor])}`,
    `I request you to:\n${requests.map((r, i) =>
      `${i + 1}. ${fill(r.text)} (${r.clauses.map(clause => clauseLabel({ clause })).join('; ')})`).join('\n')}`,
    `Thank you.\nName: ${printed.name}\nSignature: ${BLANK}\nPhone: ${BLANK}`,
    [
      'For branch use (or please give your own receipt)',
      `Received on: ${BLANK}  Reference: ${BLANK}`,
      `[ ] Papers complete  [ ] Missing: ${BLANK}`,
      `Signature or stamp: ${BLANK}`,
    ].join('\n'),
  ].join('\n\n')

  const rules = clauseSummary(requests.flatMap(r => r.clauses))
  const short = [
    'To: The Branch Manager',
    [fill(letter.short), ...requests.map(r => fill(r.short))].join(' '),
    ...(rules ? [`(${rules})`] : []),
    `${printed.name}, date ${SHORT_BLANK}`,
  ].join('\n')

  return { full, short, meaning: [...letter.opening, ...requests].map(part => part.meaning) }
}
