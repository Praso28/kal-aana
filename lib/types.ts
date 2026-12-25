import { z } from 'zod'

export const errandIds = ['dormant', 'kyc', 'zero-balance', 'late-parent', 'property-papers', 'parent-cant-come'] as const
export const ErrandId = z.enum(errandIds)
export type ErrandId = z.infer<typeof ErrandId>

export const Answer = z.enum(['yes', 'no', 'unknown'])
export type Answer = z.infer<typeof Answer>
export const Answers = z.record(z.string(), Answer)
export type Answers = z.infer<typeof Answers>

export const Card = z.object({
  id: z.string(),
  errand: ErrandId,
  clerkLine: z.string(),
  samples: z.array(z.string()),
  say: z.object({ self: z.string(), relative: z.string().nullable() }),
  paragraph: z.string(),
  clause: z.string(),
  quote: z.string(),
  /** For a complaint about a missed date, when `quote` doesn't cover the time limit. */
  deadlineQuote: z.string().optional(),
  matchWhen: z.string(),
  /** Check answers this card's sentence depends on. It stays hidden unless all of them hold. */
  needs: Answers.optional(),
  note: z.string().nullable(),
  checkedBy: z.string().nullable(),
  checkedOn: z.string().nullable(),
})
export type Card = z.infer<typeof Card>

export const BankType = z.enum(['commercial', 'other', 'unknown'])
export type BankType = z.infer<typeof BankType>

export type Verdict =
  | { status: 'ok' }
  | { status: 'not-covered' | 'clerk-right' | 'not-sure'; message: string }
  | { status: 'switch'; to: ErrandId }

export const Visit = z.object({
  date: z.string(),
  cardId: z.string().nullable(),
  heard: z.string(),
  outcome: z.enum(['accepted', 'papers-missing', 'no-receipt', 'refused']),
  missing: z.array(z.string()),
  papersCompleteOn: z.string().nullable(),
})
export type Visit = z.infer<typeof Visit>

export const Case = z.object({
  v: z.literal(1),
  id: z.string(),
  errand: ErrandId,
  bank: z.string(),
  /** Chosen or typed for the letter. Missing in cases saved before branches were kept. */
  branch: z.object({ ifsc: z.string(), name: z.string(), address: z.string() }).optional(),
  bankType: BankType,
  speaker: z.enum(['self', 'relative']),
  answers: Answers,
  tasks: z.array(z.object({ id: z.string(), label: z.string(), done: z.boolean() })),
  /** The refusal the user has confirmed and is about to answer, kept so a closed phone reopens on it. */
  current: z.object({ cardId: z.string(), heard: z.string() }).nullable(),
  visits: z.array(Visit),
  due: z.object({ date: z.string(), kind: z.enum(['rbi', 'suggested']), label: z.string() }).nullable(),
  complaintSentOn: z.string().nullable(),
  status: z.enum(['open', 'done']),
})
export type Case = z.infer<typeof Case>
