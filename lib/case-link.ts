import { errands } from './eligibility'
import { LANGUAGES, type Lang } from './langs'
import type { ErrandId } from './types'

const views = ['main', 'questions', 'refusal', 'answer', 'letter', 'visit', 'date'] as const
export type CaseViewName = (typeof views)[number]

const PATTERN = /^#\/case\/([^/]+)(?:\/([^/]+))?$/

/** The open screen lives in the hash, so the phone's Back button and a reload both work, even offline. */
export function caseLink(id: string, view: CaseViewName = 'main'): string {
  return view === 'main' ? `#/case/${id}` : `#/case/${id}/${view}`
}

export function parseCaseLink(hash: string): { id: string; view: CaseViewName } | null {
  const [, id, name] = PATTERN.exec(hash) ?? []
  if (!id) return null
  return { id, view: views.find(v => v === name) ?? 'main' }
}

const NEW = '#/new/'

/** Starts an errand. A link rather than a button, so a tap made before the scripts arrive still counts. */
export function newLink(errand: ErrandId): string {
  return NEW + errand
}

export function parseNewLink(hash: string): ErrandId | null {
  return errands.find(e => hash === newLink(e.id))?.id ?? null
}

/** Chooses a language. Also a link, for the same reason. */
export const langLink = (lang: Lang): string => `#/lang/${lang}`

export function parseLangLink(hash: string): Lang | null {
  return LANGUAGES.find(({ id }) => hash === langLink(id))?.id ?? null
}
