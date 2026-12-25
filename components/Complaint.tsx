'use client'
import { useState } from 'react'
import { useLang } from '@/components/Language'
import { complaintReason, explainComplaint, renderComplaint, type ComplaintReason } from '@/lib/complaint'
import { localToday } from '@/lib/dates'
import { release } from '@/lib/format'
import type { Key } from '@/lib/i18n'
import type { LetterFields } from '@/lib/letter'
import type { Case } from '@/lib/types'
import css from './fields.module.css'
import { emptyFields, LetterFieldsForm } from './LetterFieldsForm'
import { Meaning } from './Meaning'

type Props = { case: Case; onSave: (c: Case) => void; fields?: LetterFields; today?: string }

const OFFER: Record<ComplaintReason, Key> = {
  overdue: 'Date nikal gayi. Bank ko likhit complaint bhej sakte hain.',
  refused: 'Bank ne mana kiya. Bank ko likhit complaint bhej sakte hain.',
  'no-receipt': 'Receipt nahi mili. Bank ko likhit complaint bhej sakte hain.',
}

/** Offers a draft when there is a reason to complain. The app never sends it. */
export function Complaint({ case: c, onSave, fields: initial = emptyFields, today = localToday() }: Props) {
  const phrases = useLang()
  const { t } = phrases
  const [step, setStep] = useState<'offer' | 'fields' | 'draft'>('offer')
  const [fields, setFields] = useState(initial)
  const [draft, setDraft] = useState('')
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null)
  const reason = complaintReason(c, today)
  if (!reason) return null

  function write() {
    setDraft(renderComplaint(c, c.visits.at(-1)!, fields, today, { release }))
    setCopied(null)
    setStep('draft')
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft)
      setCopied('yes')
    } catch {
      setCopied('failed')
    }
  }

  if (step === 'offer') {
    return (
      <section className="stack">
        <p>{t(OFFER[reason])}</p>
        <button className="choice" onClick={() => setStep('fields')}>{t('Complaint ka draft banaiye')}</button>
      </section>
    )
  }
  if (step === 'fields') {
    return (
      <section className="stack">
        <h2>{t('Complaint ke liye details')}</h2>
        <LetterFieldsForm case={c} fields={fields} onChange={setFields} />
        <button className="primary" onClick={write}>{t('Draft dekhiye')}</button>
      </section>
    )
  }
  return (
    <section className="stack">
      <h2>{t('Complaint ka draft')}</h2>
      <p className="warn">{t('Abhi bheja nahi gaya. Padhiye, badliye, phir khud bank ko bhejiye.')}</p>
      <Meaning title={t('Is complaint mein likha hai')} lines={explainComplaint(c, c.visits.at(-1)!, today, { release }, phrases)} />
      <label className={css.field}>
        {t('Draft')}
        <textarea rows={18} lang="en" value={draft} onChange={e => { setDraft(e.target.value); setCopied(null) }} />
      </label>
      <button className="primary" onClick={copy}>{t(copied === 'yes' ? 'Copy ho gaya' : 'Copy kijiye')}</button>
      {copied === 'failed' && <p role="status">{t('Copy nahi hua. Text ko chunkar khud copy kijiye.')}</p>}
      <button className="choice" onClick={() => onSave({ ...c, complaintSentOn: today })}>
        {t('Maine bank ko bhej di')}<small>{t('Aaj se 30 din gine jayenge')}</small>
      </button>
      <button className="quiet" onClick={() => setStep('fields')}>{t('Details badliye')}</button>
    </section>
  )
}
