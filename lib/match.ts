import { z } from 'zod'
import { AiUnavailable, failed, post } from './ai/client'
import { errands } from './eligibility'
import { release } from './format'
import type { MatchResult } from './match-result'
import { getCards } from './rules'
import { ErrandId } from './types'

const CERTAIN = 0.85
const LIKELY = 0.5
const NONE = 'none'
const ERRAND = 'errand:'

const INSTRUCTIONS =
  'A bank customer in India repeats, in any Indian language or English, what the bank clerk just told them. ' +
  'Choose the refusal that the clerk\'s words mean. Choose none if no option clearly fits.'

/** Lines that sound like a refusal but that no card answers. Some mean the clerk is right. */
const NO_CARD =
  'Unclear, a different topic, or no listed option fits. Also choose this when the clerk only says that ' +
  'the server is down, it is lunch time or a holiday, a manager or officer is absent, or to come back later for such a reason; ' +
  'that no nominee is registered; that an ID has expired; that a court or agency has frozen the account; ' +
  'that the customer has no KYC papers, already has such an account, or has papers whose details do not match; ' +
  'or asks for something the errand normally needs, such as ID or address proof, a death certificate, a claim form, ' +
  'a photo, a signature or a written declaration. ' +
  'Examples: server down hai, kal aana; sahab chhutti par hain; nominee ka naam nahi hai; aapka ID purana ho gaya; form bhariye'

/** Catches "home branch jao, charge lagega", where one certain match would hide the second refusal. */
const COUNT_QUESTION = {
  type: 'choice',
  instructions: "Count the separate refusals, demands or excuses in the clerk's words.",
  criteria: {
    one: 'The clerk gives a single refusal, demand or excuse.',
    several: 'The clerk gives two or more different ones, such as sending the customer elsewhere and also asking for money.',
  },
}

const Probabilities = z.object({ probabilities: z.record(z.string(), z.number()) })
const Reply = z.object({ answers: z.object({ refusal: Probabilities, count: Probabilities }) })

function buildCriteria(errand: ErrandId): Record<string, string> {
  const criteria: Record<string, string> = {}
  for (const card of getCards(errand, { release })) {
    criteria[card.id] = `${card.matchWhen} Examples: ${[card.clerkLine, ...card.samples].join('; ')}`
  }
  for (const other of errands) {
    if (other.id === errand) continue
    const lines = getCards(other.id, { release }).map(c => c.clerkLine)
    if (lines.length > 0) {
      criteria[ERRAND + other.id] = `Only makes sense for a different task: ${other.matchName}. Examples: ${lines.join('; ')}`
    }
  }
  criteria[NONE] = NO_CARD
  return criteria
}

const isCard = (id: string) => id !== NONE && !id.startsWith(ERRAND)

/** Turns option probabilities into what the screen may show. `several` means the line held more than one refusal. */
export function decide(probabilities: Record<string, number>, several = false): MatchResult {
  const ranked = Object.entries(probabilities).sort((a, b) => b[1] - a[1])
  const [top, ...rest] = ranked
  if (!top || top[0] === NONE || top[1] < LIKELY) return { kind: 'not-sure' }
  if (top[0].startsWith(ERRAND)) {
    return { kind: 'switch', to: ErrandId.parse(top[0].slice(ERRAND.length)) }
  }
  if (top[1] >= CERTAIN && !several) return { kind: 'one', cardId: top[0] }
  const second = several ? rest.find(([id]) => isCard(id)) : rest[0]
  return { kind: 'two', cardIds: second && isCard(second[0]) ? [top[0], second[0]] : [top[0]] }
}

export async function matchLine(line: string, errand: ErrandId): Promise<MatchResult> {
  const criteria = buildCriteria(errand)
  try {
    const reply = Reply.safeParse(await post('/v2/systemone', {
      model: 'sarvam-prism',
      state: line,
      questions: { refusal: { type: 'choice', instructions: INSTRUCTIONS, criteria }, count: COUNT_QUESTION },
    }))
    if (!reply.success) throw failed('/v2/systemone', 'unexpected answer')
    const offered = Object.entries(reply.data.answers.refusal.probabilities).filter(([id]) => id in criteria)
    return decide(Object.fromEntries(offered), reply.data.answers.count.probabilities.several >= LIKELY)
  } catch (error) {
    if (error instanceof AiUnavailable) return { kind: 'unavailable' }
    throw error
  }
}
