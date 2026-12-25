import { dueDate } from './dates'
import { getErrand } from './eligibility'
import type { Key } from './i18n'
import type { Answers, BankType, Case, ErrandId, Visit } from './types'

const DO_KYC: Case['tasks'][number] & { label: Key } = { id: 'do-kyc', label: 'KYC ke papers taiyaar kijiye (ID aur address proof)', done: false }

export function newCase(errand: ErrandId, now: Date): Case {
  return {
    v: 1,
    id: `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    errand,
    bank: '',
    bankType: 'unknown',
    speaker: 'self',
    answers: {},
    tasks: getErrand(errand).papers.map(p => ({ ...p, done: false })),
    current: null,
    visits: [],
    due: null,
    complaintSentOn: null,
    status: 'open',
  }
}

export function answerChecks(c: Case, bankType: BankType, answers: Answers): Case {
  const tasks = c.tasks.filter(t => t.id !== DO_KYC.id)
  const needsKyc = c.errand === 'dormant' && answers.kycPapers === 'no'
  const next = { ...c, bankType, answers, tasks: needsKyc ? [DO_KYC, ...tasks] : tasks }
  return { ...next, due: dueDate(next) }
}

export function toggleTask(c: Case, id: string): Case {
  if (id === DO_KYC.id) return answerChecks(c, c.bankType, { ...c.answers, kycPapers: 'yes' })
  return { ...c, tasks: c.tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t)) }
}

export function applyVisit(c: Case, visit: Visit): Case {
  const known = new Set(c.tasks.map(t => t.label))
  const added = [...new Set(visit.missing)]
    .filter(label => !known.has(label))
    .map((label, i) => ({ id: `missing-${c.visits.length}-${i}`, label, done: false }))
  const next: Case = {
    ...c,
    tasks: [...c.tasks, ...added],
    visits: [...c.visits, visit],
    current: null,
    status: 'open',
  }
  return { ...next, due: dueDate(next) }
}

/** Only the user knows when the bank has really finished, so only they can close a case. */
export function finishCase(c: Case): Case {
  return { ...c, status: 'done', due: null }
}

export function reopenCase(c: Case): Case {
  const next: Case = { ...c, status: 'open' }
  return { ...next, due: dueDate(next) }
}
