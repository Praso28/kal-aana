/** Up to three characters that are neither letters nor digits, such as ". " or an invisible one. */
const GAP = '[^\\p{L}\\p{Nd}]{0,3}'
const PAN = new RegExp(`\\b[a-z]{5}${GAP}\\p{Nd}{4}${GAP}[a-z]\\b`, 'giu')
/** Six or more digits in any script, however they are split up. */
const LONG_NUMBER = new RegExp(`\\p{Nd}(?:${GAP}\\p{Nd}){5,}`, 'gu')

export const MASK = '[number]'

/**
 * Masks account, phone, Aadhaar and PAN numbers before text leaves the phone.
 * It would rather mask a date or a large amount than let an account number through.
 */
export function redact(text: string): string {
  return text.replace(PAN, MASK).replace(LONG_NUMBER, MASK)
}
