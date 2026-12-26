'use client'
import { LanguageList, useLang } from '@/components/Language'
import type { Lang } from '@/lib/langs'

type Props = { early?: Lang | null; onChosen?: () => void }

/** The first screen a new visitor sees. English sits beside Hindi for anyone who reads neither the script nor the language. */
export function Welcome({ early, onChosen }: Props) {
  const { t } = useLang()
  return (
    <div className="screen">
      <header className="hero">
        <h1>{t('Kal Aana')}</h1>
        <h2>{t('Apni bhasha chuniye')}</h2>
        <p className="lead" lang="en">Choose your language</p>
      </header>
      <LanguageList early={early} onChosen={onChosen} />
    </div>
  )
}
