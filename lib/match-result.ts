import { z } from 'zod'
import { ErrandId } from './types'

export const MatchResult = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('one'), cardId: z.string() }),
  /** Likely but not certain. Holds one card when the runner-up isn't a card. */
  z.object({ kind: z.literal('two'), cardIds: z.array(z.string()).min(1).max(2) }),
  z.object({ kind: z.literal('switch'), to: ErrandId }),
  z.object({ kind: z.literal('not-sure') }),
  z.object({ kind: z.literal('unavailable') }),
])
export type MatchResult = z.infer<typeof MatchResult>
