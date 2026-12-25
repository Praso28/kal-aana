import { addDays } from './dates'

const MAX_LINE_BYTES = 75

const compact = (date: string) => date.replaceAll('-', '')

function escapeText(text: string): string {
  return text.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n')
}

/** Long lines continue on the next line after a space. Counted in bytes, split between characters. */
function fold(line: string): string {
  const encoder = new TextEncoder()
  let folded = ''
  let bytes = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (bytes + size > MAX_LINE_BYTES) {
      folded += '\r\n '
      bytes = 1
    }
    folded += char
    bytes += size
  }
  return folded
}

/** Stable, so opening the same reminder twice updates it instead of adding a copy. */
function eventId(title: string, date: string): string {
  let hash = 0
  for (const char of title) hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  return `${compact(date)}-${hash.toString(36)}@kal-aana`
}

/** An all-day calendar event with a 9 AM reminder. `details` is what someone needs if the saved case is gone. */
export function toIcs(title: string, date: string, details = ''): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kal Aana//Reminder//EN',
    'BEGIN:VEVENT',
    `UID:${eventId(title, date)}`,
    `DTSTAMP:${compact(date)}T000000Z`,
    `DTSTART;VALUE=DATE:${compact(date)}`,
    `DTEND;VALUE=DATE:${compact(addDays(date, 1))}`,
    `SUMMARY:${escapeText(title)}`,
    ...(details ? [`DESCRIPTION:${escapeText(details)}`] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(title)}`,
    'TRIGGER:PT9H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(line => `${fold(line)}\r\n`).join('')
}
