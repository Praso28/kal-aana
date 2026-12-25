import { langs, type Lang } from './i18n'

export const LANG_KEY = 'kal-aana-lang'
export const DEFAULT_LANG: Lang = 'hi'

const listeners = new Set<() => void>()
/** Kept here too, so the switch still works where storage is blocked. */
let chosen: Lang | null = null

export function getLang(): Lang {
  if (chosen) return chosen
  try {
    const saved = localStorage.getItem(LANG_KEY)
    chosen = langs.find(lang => lang === saved) ?? DEFAULT_LANG
  } catch {
    chosen = DEFAULT_LANG
  }
  return chosen
}

export function setLang(lang: Lang): void {
  chosen = lang
  try {
    localStorage.setItem(LANG_KEY, lang)
  } catch {
    // The choice then lasts until the page is closed.
  }
  for (const listener of listeners) listener()
}

export function onLangChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
