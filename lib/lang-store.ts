import { hasWords, loadWords } from './i18n'
import { findLang, type Lang } from './langs'

export const LANG_KEY = 'kal-aana-lang'
export const DEFAULT_LANG: Lang = 'hi'

const listeners = new Set<() => void>()
/** What the user picked. Undefined until storage has been read. Kept here too, as storage may be blocked. */
let chosen: Lang | null | undefined
/** What is on screen, which trails the choice while its words load. */
let shown: Lang | null = null
let latest = 0

const notify = () => { for (const listener of listeners) listener() }

function saved(): Lang | null {
  try {
    return findLang(localStorage.getItem(LANG_KEY))
  } catch {
    return null
  }
}

/** Reads the saved choice once. If its words can't be fetched, the app opens in Hindi rather than not at all. */
function start(): void {
  if (chosen !== undefined) return
  chosen = saved()
  const lang = chosen ?? DEFAULT_LANG
  if (hasWords(lang)) {
    shown = lang
    return
  }
  const ask = ++latest
  loadWords(lang).then(() => lang, () => DEFAULT_LANG).then(ready => {
    if (ask !== latest) return
    shown = ready
    notify()
  })
}

export function getLang(): Lang {
  start()
  return shown ?? DEFAULT_LANG
}

/** False while a saved language is still loading, when the screen would be in the wrong one. */
export function isLangReady(): boolean {
  start()
  return shown !== null
}

export function hasChosenLang(): boolean {
  start()
  return Boolean(chosen)
}

/** Switches once the words have arrived. Returns false, and changes nothing, if they can't be fetched. */
export async function setLang(lang: Lang): Promise<boolean> {
  start()
  const ask = ++latest
  try {
    await loadWords(lang)
  } catch {
    if (ask === latest) {
      shown ??= DEFAULT_LANG
      notify()
    }
    return false
  }
  // A later tap wins over a slower earlier one.
  if (ask !== latest) return true
  chosen = shown = lang
  try {
    localStorage.setItem(LANG_KEY, lang)
  } catch {
    // The choice then lasts until the page is closed.
  }
  notify()
  return true
}

export function onLangChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
