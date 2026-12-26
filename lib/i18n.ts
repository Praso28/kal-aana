import hindi from '@/data/hindi.json'
import { isLoaded, languageOf, type Lang, type LoadedLang } from './langs'

export type { Lang } from './langs'

/** A sentence the app can show, written in Hinglish. data/hindi.json gives each one in Hindi script. */
export type Key = keyof typeof hindi
type Words = Record<string, string>

const LOADERS: Record<LoadedLang, () => Promise<{ default: Words }>> = {
  mr: () => import('@/data/lang/mr.json'),
}

const words: Partial<Record<Lang, Words>> = { hi: hindi, hinglish: {} }

export type Phrases = {
  lang: Lang
  /** Shows one of the app's own sentences, filling each {name} from `values`. */
  t: (key: Key, values?: Record<string, string>) => string
  /** Shows text from a data file or a saved case. The user's own words have no translation and stay as typed. */
  own: (text: string) => string
  /** "2026-12-25" becomes "25 December 2026" or "25 दिसंबर 2026". */
  date: (date: string) => string
}

function makePhrases(lang: Lang, dictionary: Words): Phrases {
  const own = (text: string) => (Object.hasOwn(dictionary, text) ? dictionary[text] : text)
  // Ordinary digits in every script, so a date matches what is printed on the bank's papers.
  const locale = lang === 'hinglish' ? 'en-GB' : `${languageOf(lang).tag}-IN-u-nu-latn`
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' })
  return {
    lang,
    own,
    t: (key, values = {}) => own(key).replace(/\{(\w+)\}/g, (hole, name: string) => values[name] ?? hole),
    date: date => dates.format(new Date(`${date}T00:00:00Z`)),
  }
}

const made: Partial<Record<Lang, Phrases>> = {}

export const hasWords = (lang: Lang): boolean => lang in words

/** Fetches a language's words. Fails without a network, unless they are already saved on the phone. */
export async function loadWords(lang: Lang): Promise<void> {
  if (isLoaded(lang) && !hasWords(lang)) words[lang] = (await LOADERS[lang]()).default
}

export function phrases(lang: Lang): Phrases {
  const dictionary = words[lang]
  if (!dictionary) throw new Error(`The words for ${lang} have not been loaded`)
  return (made[lang] ??= makePhrases(lang, dictionary))
}
