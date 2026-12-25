import { newCase } from './case'
import { errands } from './eligibility'
import { Case, type ErrandId } from './types'

export const STORAGE_KEY = 'kal-aana'

function write(cases: Case[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cases))
  } catch {
    // Storage full or blocked: the open screen still works, it just won't be remembered.
  }
}

/** Cases live only in this browser. Anything this build can't read is skipped, never thrown. */
export function loadCases(): Case[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(raw)) return []
    return raw
      .flatMap(item => {
        const parsed = Case.safeParse(item)
        return parsed.success ? [parsed.data] : []
      })
      .filter(c => errands.some(e => e.id === c.errand))
  } catch {
    return []
  }
}

export function saveCase(c: Case): void {
  write([c, ...loadCases().filter(x => x.id !== c.id)])
}

export function deleteCase(id: string): void {
  write(loadCases().filter(c => c.id !== id))
}

/** Starts an errand, or returns to one that was opened but never answered. */
export function openCase(errand: ErrandId, now: Date): Case {
  const untouched = loadCases().find(c =>
    c.errand === errand && c.bankType === 'unknown' && Object.keys(c.answers).length === 0 && c.visits.length === 0)
  if (untouched) return untouched
  const c = newCase(errand, now)
  saveCase(c)
  return c
}
