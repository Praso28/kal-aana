'use client'
import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useLang } from '@/components/Language'
import { UNCHECKED, release } from '@/lib/format'
import { letterClauses, renderLetter } from '@/lib/letter'
import { isClauseChecked } from '@/lib/rules'
import type { Case } from '@/lib/types'
import { useLetterFields } from '@/lib/use-letter-fields'
import css from './Letter.module.css'
import { LetterFieldsForm } from './LetterFieldsForm'
import { Meaning } from './Meaning'

type Props = { case: Case; onSave: (c: Case) => void; /** The next step. */ children?: ReactNode }

export function Letter({ case: c, onSave, children }: Props) {
  const { t, own } = useLang()
  const [fields, setFields] = useLetterFields(c, onSave)
  const [showShort, setShowShort] = useState(false)
  const { full, short, meaning } = renderLetter(c, fields, { release })

  return (
    <section className="split">
      <div className="stack">
        <div className="tight">
          <h2>{t('Branch ke liye letter')}</h2>
          <p className="soft">{t('Ise papers ke saath counter par dijiye. Neeche wala hissa branch bharegi.')}</p>
        </div>
        <LetterFieldsForm case={c} fields={fields} onChange={setFields} />
      </div>
      <div className="stack">
        <Meaning title={t('Is letter mein likha hai')} lines={meaning.map(own)} />
        <div className="sheet">
          <pre className={css.text} lang="en">{showShort ? short : full}</pre>
          {!letterClauses(c, { release }).every(isClauseChecked) && <p className="warn">{t(UNCHECKED)}</p>}
        </div>
        <button className="primary" onClick={() => window.print()}>{t('Letter print kijiye')}</button>
        <button className="quiet" onClick={() => setShowShort(!showShort)}>
          {t(showShort ? 'Poora letter dekhiye' : 'Printer nahi hai? Haath se likhne wala chhota letter')}
        </button>
        {children}
      </div>
      {typeof document !== 'undefined' &&
        createPortal(<pre className={css.printout} lang="en" aria-hidden>{full}</pre>, document.body)}
    </section>
  )
}
