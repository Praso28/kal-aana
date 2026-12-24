const PAN = /\b[a-z]{5}\d{4}[a-z]\b/gi
/** Six or more digits in any script, even when spaces, dashes or invisible characters split them. */
const LONG_NUMBER = /\p{Nd}(?:[\s\p{Pd}\u200b-\u200d\u2060]*\p{Nd}){5,}/gu

/** Masks account, phone, Aadhaar and PAN numbers before text leaves the phone. */
export function redact(text: string): string {
  return text.replace(PAN, '[number]').replace(LONG_NUMBER, '[number]')
}
