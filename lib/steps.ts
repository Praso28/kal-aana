import type { CaseViewName } from './case-link'
import type { Case } from './types'

export const STEPS = ['papers', 'bank', 'letter', 'date'] as const
export type Step = (typeof STEPS)[number]

/** The step a screen belongs to. The opening questions come before the first one. */
export function stepOf(view: CaseViewName): Step | null {
  switch (view) {
    case 'questions': return null
    case 'main': return 'papers'
    case 'refusal':
    case 'answer': return 'bank'
    case 'letter': return 'letter'
    case 'visit':
    case 'date': return 'date'
  }
}

/** The bank step: the answer to the refusal in hand, or the list to find one. */
export const bankView = (c: Case): CaseViewName => (c.current ? 'answer' : 'refusal')

/** The screen to show when the user comes back to an errand. */
export function resumeView(c: Case): CaseViewName {
  if (c.status === 'done') return 'main'
  if (c.due || c.complaintSentOn) return 'date'
  if (c.current) return 'answer'
  const last = c.visits.at(-1)
  return last && last.outcome !== 'papers-missing' ? 'date' : 'main'
}
