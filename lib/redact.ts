/** Up to five characters that are neither letters nor digits, such as ". " or an invisible one. */
const GAP = '[^\\p{L}\\p{Nd}]{0,5}'
const PAN = new RegExp(`\\b[a-z]{5}${GAP}\\p{Nd}{4}${GAP}[a-z]\\b`, 'giu')
/** Six or more digits in any script, however they are split up. */
const LONG_NUMBER = new RegExp(`\\p{Nd}(?:${GAP}\\p{Nd}){5,}`, 'gu')
const AND = 'aur|and|x|और|आणि|व|এবং|আর|ও|અને|ਅਤੇ|ਤੇ|ଏବଂ|ଓ|మరియు|ಮತ್ತು|மற்றும்|കൂടാതെ|പിന്നെ'
/** Groups of four read out with a word between them, as in "1234 aur 5678". */
const SPOKEN_GROUPS = new RegExp(`(?<!\\p{Nd})\\p{Nd}{4}(?:\\s*(?:${AND})\\s*\\p{Nd}{4})+(?!\\p{Nd})`, 'giu')

export const MASK = '[number]'

/**
 * Masks account, phone, Aadhaar and PAN numbers before text leaves the phone.
 * It would rather mask a date or a large amount than let an account number through.
 */
export function redact(text: string): string {
  return text.replace(PAN, MASK).replace(SPOKEN_GROUPS, MASK).replace(LONG_NUMBER, MASK)
}
