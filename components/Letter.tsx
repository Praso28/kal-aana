'use client'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { UNCHECKED, release } from '@/lib/format'
import { letterClauses, renderLetter, type LetterFields } from '@/lib/letter'
import { isClauseChecked } from '@/lib/rules'
import type { Case } from '@/lib/types'
import css from './Letter.module.css'
import { emptyFields, LetterFieldsForm } from './LetterFieldsForm'
import { Meaning } from './Meaning'

type Props = { case: Case; /** Starting values. */ fields?: LetterFields }

export function Letter({ case: c, fields: initial = emptyFields }: Props) {
  const [fields, setFields] = useState(initial)
  const [showShort, setShowShort] = useState(false)
  const { full, short, meaning } = renderLetter(c, fields, { release })

  return (
    <section className="stack">
      <div className="tight">
        <h2>Branch ke liye letter</h2>
        <p className="soft">Ise kaagazon ke saath counter par dijiye. Neeche wala hissa branch bharegi.</p>
      </div>
      <LetterFieldsForm case={c} fields={fields} onChange={setFields} />
      <Meaning title="Is letter mein likha hai" lines={meaning} />
      <div className="sheet">
        <pre className={css.text} lang="en">{showShort ? short : full}</pre>
        {!letterClauses(c, { release }).every(isClauseChecked) && <p className="warn">{UNCHECKED}</p>}
      </div>
      <button className="primary" onClick={() => window.print()}>Letter print kijiye</button>
      <button className="quiet" onClick={() => setShowShort(!showShort)}>
        {showShort ? 'Poora letter dekhiye' : 'Printer nahi hai? Haath se likhne wala chhota letter'}
      </button>
      {typeof document !== 'undefined' &&
        createPortal(<pre className={css.printout} lang="en" aria-hidden>{full}</pre>, document.body)}
    </section>
  )
}
