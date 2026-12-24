import type { Case, ErrandId, Visit } from '@/lib/types'

export function makeCase(errand: ErrandId, overrides: Partial<Case> = {}): Case {
  return {
    v: 1, id: 'case-1', errand, bank: 'Example Bank', bankType: 'commercial', speaker: 'self',
    answers: {}, tasks: [], current: null, visits: [], due: null, complaintSentOn: null, status: 'open',
    ...overrides,
  }
}

export function makeVisit(overrides: Partial<Visit> = {}): Visit {
  return {
    date: '2026-12-25', cardId: null, heard: '', outcome: 'refused', missing: [], papersCompleteOn: null,
    ...overrides,
  }
}
