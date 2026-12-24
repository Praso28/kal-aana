import { z } from 'zod'

export const errandIds = ['dormant', 'kyc', 'zero-balance', 'late-parent', 'property-papers', 'parent-cant-come'] as const
export const ErrandId = z.enum(errandIds)
export type ErrandId = z.infer<typeof ErrandId>

export const Card = z.object({
  id: z.string(),
  errand: ErrandId,
  clerkLine: z.string(),
  samples: z.array(z.string()),
  say: z.object({ self: z.string(), relative: z.string().nullable() }),
  paragraph: z.string(),
  clause: z.string(),
  quote: z.string(),
  matchWhen: z.string(),
  note: z.string().nullable(),
  checkedBy: z.string().nullable(),
  checkedOn: z.string().nullable(),
})
export type Card = z.infer<typeof Card>

export const BankType = z.enum(['commercial', 'other', 'unknown'])
export type BankType = z.infer<typeof BankType>

export const Answer = z.enum(['yes', 'no', 'unknown'])
export type Answer = z.infer<typeof Answer>
export const Answers = z.record(z.string(), Answer)
export type Answers = z.infer<typeof Answers>

export type Verdict =
  | { status: 'ok' }
  | { status: 'not-covered' | 'clerk-right' | 'not-sure'; message: string }
  | { status: 'switch'; to: ErrandId }
