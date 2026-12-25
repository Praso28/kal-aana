import { complaintDates } from './dates'
import { phrases, type Phrases } from './i18n'
import type { Case } from './types'

/**
 * What the calendar should hold in case the phone's browser clears the saved case.
 * The user's name, account and note stay out, because calendars are often synced and shared.
 */
export function reminderDetails(c: Case, address: string, { t, date }: Phrases = phrases('hinglish')): string {
  const visit = c.visits.at(-1)
  return [
    [c.bank, c.branch?.name].filter(Boolean).join(', '),
    visit && t('Branch gaye the: {date}', { date: date(visit.date) }),
    c.complaintSentOn && t('Bank ko complaint bheji: {date}', { date: date(c.complaintSentOn) }),
    c.complaintSentOn && t('RBI Ombudsman ke liye aakhri date: {date}', { date: date(complaintDates(c.complaintSentOn).ombudsmanUntil) }),
    address,
  ].filter(Boolean).join('\n')
}
