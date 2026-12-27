'use client'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Icon } from '@/components/Icon'
import { langLink } from '@/lib/case-link'
import { phrases, type Phrases } from '@/lib/i18n'
import { DEFAULT_LANG, getLang, hasChosenLang, isLangReady, onLangChange, setLang } from '@/lib/lang-store'
import { LANGUAGES, languageOf, type Lang } from '@/lib/langs'

/** The app's words in the language the user has chosen. The server always sends Hindi. */
export function useLang(): Phrases {
  return phrases(useSyncExternalStore(onLangChange, getLang, () => DEFAULT_LANG))
}

/** Null on the server, which can't know. */
export function useHasChosenLang(): boolean | null {
  return useSyncExternalStore<boolean | null>(onLangChange, hasChosenLang, () => null)
}

export function useLangReady(): boolean {
  return useSyncExternalStore(onLangChange, isLangReady, () => false)
}

/** Tells screen readers and the browser which language the page is in. */
export function PageLanguage() {
  const { lang } = useLang()
  useEffect(() => { document.documentElement.lang = languageOf(lang).tag }, [lang])
  return null
}

type ListProps = {
  /** Picked before the scripts arrived, by following the link. */
  early?: Lang | null
  current?: Lang
  onChosen?: () => void
}

/** Every language in its own script. Links, so a tap made before the scripts arrive still counts. */
export function LanguageList({ early = null, current, onChosen }: ListProps) {
  const { t } = useLang()
  const [failed, setFailed] = useState(false)

  async function choose(lang: Lang) {
    setFailed(false)
    if (await setLang(lang)) onChosen?.()
    else setFailed(true)
  }
  useEffect(() => { if (early) void choose(early) }, [early])

  return (
    <>
      <ul className="languages">
        {LANGUAGES.map(({ id, name, tag }) => (
          <li key={id}>
            <a
              href={langLink(id)} lang={tag} aria-current={id === current || undefined}
              onClick={event => { event.preventDefault(); void choose(id) }}
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
      {failed && <p className="warn" role="status">{t('Ye bhasha abhi nahi khuli. Network aane par dobara chuniye.')}</p>}
    </>
  )
}

/** Sits in every screen's header. Changing the language leaves the user where they were. */
export function LanguageButton() {
  const { t, lang } = useLang()
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const close = () => dialog.current?.close()
  return (
    <>
      <button
        className="language" aria-label={t('Bhasha badliye')} aria-haspopup="dialog"
        onClick={() => { setOpen(true); dialog.current?.showModal() }}
      >
        <Icon name="language" size="1.625rem" />
      </button>
      <dialog
        ref={dialog} className="sheet-dialog" aria-label={t('Apni bhasha chuniye')} onClose={() => setOpen(false)}
        onClick={event => { if (event.target === event.currentTarget) close() }}
      >
        {open && (
          <div className="stack">
            <h2>{t('Apni bhasha chuniye')}</h2>
            <LanguageList current={lang} onChosen={close} />
            <button className="quiet" onClick={close}>{t('Wapas')}</button>
          </div>
        )}
      </dialog>
    </>
  )
}
