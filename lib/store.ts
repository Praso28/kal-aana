import { Case } from './types'

const KEY = 'kal-aana'

/** Cases live only in this browser. Anything unreadable is skipped, never thrown. */
export function loadCases(): Case[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(raw)) return []
    return raw.flatMap(item => {
      const parsed = Case.safeParse(item)
      return parsed.success ? [parsed.data] : []
    })
  } catch {
    return []
  }
}

export function saveCase(c: Case): void {
  const others = loadCases().filter(x => x.id !== c.id)
  try {
    localStorage.setItem(KEY, JSON.stringify([c, ...others]))
  } catch {
    // Storage full or blocked: the open screen still works, it just won't be remembered.
  }
}
