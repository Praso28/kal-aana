import hindi from '@/data/hindi.json'

export const langs = ['hi', 'hinglish'] as const
export type Lang = (typeof langs)[number]

/** A sentence the app can show, written in Hinglish. data/hindi.json gives each one in Hindi script. */
export type Key = keyof typeof hindi

const DATE_LOCALE: Record<Lang, string> = { hi: 'hi-IN-u-nu-latn', hinglish: 'en-GB' }

export type Phrases = {
  lang: Lang
  /** Shows one of the app's own sentences, filling each {name} from `values`. */
  t: (key: Key, values?: Record<string, string>) => string
  /** Shows text from a data file or a saved case. The user's own words have no translation and stay as typed. */
  own: (text: string) => string
  /** "2026-12-25" becomes "25 December 2026" or "25 दिसंबर 2026". */
  date: (date: string) => string
}

function makePhrases(lang: Lang): Phrases {
  const own = (text: string) =>
    lang === 'hi' && Object.hasOwn(hindi, text) ? hindi[text as Key] : text
  const dates = new Intl.DateTimeFormat(DATE_LOCALE[lang], { dateStyle: 'long', timeZone: 'UTC' })
  return {
    lang,
    own,
    t: (key, values = {}) => own(key).replace(/\{(\w+)\}/g, (hole, name: string) => values[name] ?? hole),
    date: date => dates.format(new Date(`${date}T00:00:00Z`)),
  }
}

const made: Record<Lang, Phrases> = { hi: makePhrases('hi'), hinglish: makePhrases('hinglish') }

export const phrases = (lang: Lang): Phrases => made[lang]
