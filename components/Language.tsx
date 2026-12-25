'use client'
import { useEffect, useSyncExternalStore } from 'react'
import { phrases, type Lang, type Phrases } from '@/lib/i18n'
import { DEFAULT_LANG, getLang, onLangChange, setLang } from '@/lib/lang-store'

/** The app's words in the language the user has chosen. The server always sends Hindi. */
export function useLang(): Phrases {
  return phrases(useSyncExternalStore(onLangChange, getLang, () => DEFAULT_LANG))
}

/** Tells screen readers and the browser which language the page is in. */
export function PageLanguage() {
  const { lang } = useLang()
  useEffect(() => { document.documentElement.lang = lang === 'hi' ? 'hi' : 'hi-Latn' }, [lang])
  return null
}

const NAMES: [Lang, string][] = [['hi', 'हिंदी'], ['hinglish', 'Hinglish']]

export function LanguageSwitch() {
  const { lang } = useLang()
  return (
    <div className="switch">
      {NAMES.map(([value, name]) => (
        <button key={value} aria-pressed={lang === value} onClick={() => setLang(value)}>{name}</button>
      ))}
    </div>
  )
}
