import { isConversion } from './eligibility'
import type { Key } from './i18n'
import type { Case } from './types'

const DAY_MS = 86_400_000
const SUGGESTED_DAYS = 7
const OMBUDSMAN_WAIT_DAYS = 30
const OMBUDSMAN_WINDOW_DAYS = 90

/** Dates are plain "YYYY-MM-DD" strings, worked out in UTC so the phone's time zone can't shift a day. */
function parse(date: string): Date {
  const parsed = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime()) || format(parsed) !== date) throw new RangeError(`Not a date: "${date}"`)
  return parsed
}

function format(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function addDays(date: string, days: number): string {
  return format(new Date(parse(date).getTime() + days * DAY_MS))
}

/** Banks close on Sundays and on the second and fourth Saturdays. */
function isWorkingDay(date: string): boolean {
  const day = parse(date)
  if (day.getUTCDay() === 0) return false
  if (day.getUTCDay() !== 6) return true
  const nthSaturday = Math.ceil(day.getUTCDate() / 7)
  return nthSaturday !== 2 && nthSaturday !== 4
}

function addWorkingDays(date: string, days: number): string {
  let result = date
  for (let left = days; left > 0;) {
    result = addDays(result, 1)
    if (isWorkingDay(result)) left--
  }
  return result
}

/**
 * The day the bank first confirmed it had everything. Asking for another paper cancels that.
 * For property papers it is the day the loan was repaid or settled. The user gives that date, so the last one given is a correction.
 */
function clockStart(c: Case): string | null {
  if (c.errand === 'property-papers') {
    return c.visits.reduce<string | null>((latest, visit) => visit.papersCompleteOn ?? latest, null)
  }
  return c.visits.reduce<string | null>(
    (start, visit) => (visit.outcome === 'papers-missing' ? null : start ?? visit.papersCompleteOn), null)
}

type Due = NonNullable<Case['due']> & { label: Key }

/** Para 359 gives a bank 30 more days when it has lost the property papers. */
export function papersAreLost(c: Case): boolean {
  return c.visits.some(v => v.cardId === 'papers-lost')
}

function rbiDue(c: Case, start: string): Due | null {
  if (c.errand === 'dormant') {
    return { date: addWorkingDays(start, 3), kind: 'rbi', label: 'Poore application ke baad 3 working day. Bank ki chhuttiyan nahi gini hain' }
  }
  if (c.errand === 'late-parent') {
    return { date: addDays(start, 15), kind: 'rbi', label: 'Saare papers milne ke 15 din baad' }
  }
  if (c.errand === 'property-papers') {
    return papersAreLost(c)
      ? { date: addDays(start, 60), kind: 'rbi', label: 'Loan chukne ya settle hone ke 60 din baad, kyunki papers kho gaye hain' }
      : { date: addDays(start, 30), kind: 'rbi', label: 'Loan chukne ya settle hone ke 30 din baad' }
  }
  if (isConversion(c)) {
    return { date: addDays(start, 7), kind: 'rbi', label: 'Likhit request milne ke 7 din baad' }
  }
  return null
}

/** RBI sets no deadline for these, so the app suggests when to ask again. */
function hasNoRbiDeadline(c: Case): boolean {
  return c.errand === 'kyc' || c.errand === 'parent-cant-come' || (c.errand === 'zero-balance' && !isConversion(c))
}

export function dueDate(c: Case): Due | null {
  const lastVisit = c.visits.at(-1)
  if (!lastVisit || c.status === 'done') return null
  if (hasNoRbiDeadline(c)) {
    if (lastVisit.outcome === 'papers-missing') return null
    return { date: addDays(lastVisit.date, SUGGESTED_DAYS), kind: 'suggested', label: 'Ye hamari salah hai, RBI ka rule nahi' }
  }
  const start = clockStart(c)
  return start ? rbiDue(c, start) : null
}

/**
 * When the RBI Ombudsman will take a complaint. The bank gets 30 full days, so the first day is the one after.
 * The 90 days run from the end of those 30. `receivedOn` is when the bank got the complaint.
 */
export function complaintDates(receivedOn: string): { ombudsmanFrom: string; ombudsmanUntil: string } {
  const waitEnds = addDays(receivedOn, OMBUDSMAN_WAIT_DAYS)
  return { ombudsmanFrom: addDays(waitEnds, 1), ombudsmanUntil: addDays(waitEnds, OMBUDSMAN_WINDOW_DAYS) }
}

export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
