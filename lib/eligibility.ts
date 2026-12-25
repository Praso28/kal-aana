import { z } from 'zod'
import errandData from '@/data/errands.json'
import type { Key } from './i18n'
import { ErrandId, type Answers, type BankType, type Case, type Verdict } from './types'

const Stop = z.intersection(
  z.object({ id: z.string(), ask: z.string(), stops: z.enum(['yes', 'no']) }),
  z.union([
    z.object({ status: z.enum(['not-covered', 'clerk-right', 'not-sure']), message: z.string() }),
    z.object({ status: z.literal('switch'), to: ErrandId }),
  ]),
)
/** Only shapes the letter and dates, so every answer, "unknown" included, lets the errand go on. */
const Detail = z.strictObject({ id: z.string(), ask: z.string(), stops: z.undefined().optional() })
const Check = z.union([Stop, Detail])
export type Check = z.infer<typeof Check>

const Errand = z.object({
  id: ErrandId,
  title: z.string(),
  subtitle: z.string(),
  /** How the matcher is told about this errand while another one is open. */
  matchName: z.string(),
  papers: z.array(z.object({ id: z.string(), label: z.string() })),
  checks: z.array(Check),
})
export type Errand = z.infer<typeof Errand>

export const errands = Errand.array().parse(errandData.errands)

export function getErrand(id: ErrandId): Errand {
  const errand = errands.find(e => e.id === id)
  if (!errand) throw new Error(`No errand data for ${id}`)
  return errand
}

const OTHER_BANK: Key = 'Ye rule sirf commercial banks ke hain. Co-operative, gramin, small finance, payments bank aur loan company ke rule alag hain, isliye hum yahan jawab nahi dete.'
const UNKNOWN_BANK: Key = 'Pehle pata kijiye ki bank kaunsi tarah ka hai. Passbook par poora naam likha hota hai.'
const UNKNOWN_ANSWER: Key = 'Pakka nahi pata. Pehle ye baat bank se poochh lijiye, phir yahan wapas aaiye.'

/** Runs an errand's checks in order. The first one that isn't clearly fine decides. */
export function checkEligibility(errand: ErrandId, bankType: BankType, answers: Answers): Verdict {
  if (bankType === 'other') return { status: 'not-covered', message: OTHER_BANK }
  if (bankType === 'unknown') return { status: 'not-sure', message: UNKNOWN_BANK }
  for (const check of getErrand(errand).checks) {
    if (!check.stops) continue
    const answer = answers[check.id] ?? 'unknown'
    if (answer === 'unknown') return { status: 'not-sure', message: UNKNOWN_ANSWER }
    if (answer !== check.stops) continue
    return check.status === 'switch'
      ? { status: 'switch', to: check.to }
      : { status: check.status, message: check.message }
  }
  return { status: 'ok' }
}

/** True when a zero-balance request is to convert a savings account the customer already has. */
export function isConversion(c: Pick<Case, 'errand' | 'answers'>): boolean {
  return c.errand === 'zero-balance' && c.answers.convertExisting === 'yes'
}
