import { LANG_KEY } from './lang-store'
import { LANGUAGES, isLoaded } from './langs'
import { STORAGE_KEY } from './store'

/** Scripts took about 11 seconds on a very slow connection, so a shorter wait would raise false alarms. */
const GIVE_UP_MS = 15_000
export const REOPEN_ID = 'reopen'

const ids = LANGUAGES.map(lang => lang.id)

/**
 * The server can't know which language this phone uses, or whether it has a case open or saved. So it sends
 * the language choice and the Hindi home screen together. This runs before anything is drawn and lets
 * app/globals.css hide what doesn't apply. If the app's own scripts fail or never arrive, it shows a notice
 * instead of leaving the page blank.
 */
export const markReturning = `{
  let root = document.documentElement, saved = null, lang = null
  try {
    saved = localStorage.getItem('${STORAGE_KEY}')
    lang = localStorage.getItem('${LANG_KEY}')
  } catch (e) {}
  if (${JSON.stringify(ids)}.includes(lang)) root.dataset.chosen = ''
  let home = location.pathname === '/'
  if (${JSON.stringify(ids.filter(isLoaded))}.includes(lang)) root.dataset.returning = 'to-words'
  else if (home) root.dataset.returning =
    location.hash.indexOf('#/') === 0 ? 'to-case' : saved && saved !== '[]' ? 'to-home' : ''
  if ('returning' in root.dataset) {
    let giveUp = function () { if ('returning' in root.dataset) root.dataset.stuck = '' }
    addEventListener('error', function (e) { if (e.target.tagName === 'SCRIPT') giveUp() }, true)
    addEventListener('click', function (e) { if (e.target.id === '${REOPEN_ID}') location.reload() })
    setTimeout(giveUp, ${GIVE_UP_MS})
  }
}`

/** The real screen is ready, so nothing needs hiding any more. */
export function clearReturning(): void {
  const { dataset } = document.documentElement
  delete dataset.returning
  delete dataset.stuck
}
