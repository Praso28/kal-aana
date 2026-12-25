import { STORAGE_KEY } from './store'

/**
 * The server can't know whether this phone has a case open or saved, so it always sends a new visitor's
 * home screen. This runs before anything is drawn and lets app/globals.css hide what doesn't apply.
 */
export const markReturning = `try {
  var saved = localStorage.getItem('${STORAGE_KEY}')
  document.documentElement.dataset.returning =
    location.hash.indexOf('#/') === 0 ? 'to-case' : saved && saved !== '[]' ? 'to-home' : ''
} catch (e) {}`

/** The real screen is ready, so nothing needs hiding any more. */
export function clearReturning(): void {
  delete document.documentElement.dataset.returning
}
