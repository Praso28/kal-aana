import { z } from 'zod'
import { AiUnavailable, post } from './ai/client'
import { errands } from './eligibility'
import { release } from './format'
import { getCards } from './rules'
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

const CERTAIN = 0.85
const LIKELY = 0.5
const NONE = 'none'
const ERRAND = 'errand:'

const INSTRUCTIONS =
  'A bank customer in India repeats, in Hindi, Hinglish or English, what the bank clerk just told them. ' +
  'Choose the refusal that the clerk\'s words mean. Choose none if no option clearly fits.'

const Reply = z.object({
  answers: z.object({ refusal: z.object({ probabilities: z.record(z.string(), z.number()) }) }),
})

function buildCriteria(errand: ErrandId): Record<string, string> {
  const criteria: Record<string, string> = {}
  for (const card of getCards(errand, { release })) {
    criteria[card.id] = `${card.matchWhen} Examples: ${[card.clerkLine, ...card.samples].join('; ')}`
  }
  for (const other of errands) {
    if (other.id === errand) continue
    const lines = getCards(other.id, { release }).map(c => c.clerkLine)
    if (lines.length > 0) {
      criteria[ERRAND + other.id] = `Only makes sense for a different task: ${other.subtitle}. Examples: ${lines.join('; ')}`
    }
  }
  criteria[NONE] = 'Unclear, a different topic, or no listed option fits.'
  return criteria
}

/** Turns option probabilities into what the screen may show. */
export function decide(probabilities: Record<string, number>): MatchResult {
  const ranked = Object.entries(probabilities).sort((a, b) => b[1] - a[1])
  const [top, second] = ranked
  if (!top || top[0] === NONE || top[1] < LIKELY) return { kind: 'not-sure' }
  if (top[0].startsWith(ERRAND)) {
    return { kind: 'switch', to: ErrandId.parse(top[0].slice(ERRAND.length)) }
  }
  if (top[1] >= CERTAIN) return { kind: 'one', cardId: top[0] }
  const runnerUpIsCard = second && second[0] !== NONE && !second[0].startsWith(ERRAND)
  return { kind: 'two', cardIds: runnerUpIsCard ? [top[0], second[0]] : [top[0]] }
}

export async function matchLine(line: string, errand: ErrandId): Promise<MatchResult> {
  const criteria = buildCriteria(errand)
  try {
    const reply = Reply.safeParse(await post('/v2/systemone', {
      model: 'sarvam-prism',
      state: line,
      questions: { refusal: { type: 'choice', instructions: INSTRUCTIONS, criteria } },
    }))
    if (!reply.success) return { kind: 'unavailable' }
    const offered = Object.entries(reply.data.answers.refusal.probabilities).filter(([id]) => id in criteria)
    return decide(Object.fromEntries(offered))
  } catch (error) {
    if (error instanceof AiUnavailable) return { kind: 'unavailable' }
    throw error
  }
}
