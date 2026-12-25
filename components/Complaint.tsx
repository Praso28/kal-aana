'use client'
import { useState } from 'react'
import { useLang } from '@/components/Language'
import { complaintReason, explainComplaint, renderComplaint, type ComplaintReason } from '@/lib/complaint'
import { localToday } from '@/lib/dates'
import { branchEmail, complaintOffice } from '@/lib/email'
import { release } from '@/lib/format'
import type { Key } from '@/lib/i18n'
import type { Case } from '@/lib/types'
import { useLetterFields } from '@/lib/use-letter-fields'
import css from './fields.module.css'
import { LetterFieldsForm } from './LetterFieldsForm'
import { Meaning } from './Meaning'
import { SendEmail } from './SendEmail'

type Props = { case: Case; onSave: (c: Case) => void; today?: string }

const OFFER: Record<ComplaintReason, Key> = {
  overdue: 'Date nikal gayi. Bank ko likhit complaint bhej sakte hain.',
  refused: 'Bank ne mana kiya. Bank ko likhit complaint bhej sakte hain.',
  'no-receipt': 'Receipt nahi mili. Bank ko likhit complaint bhej sakte hain.',
  unsettled: 'Branch se baat nahi bani? Ab bank ke complaint office ko likh sakte hain.',
}

/** Offers a draft when there is a reason to complain. The app never sends it. */
export function Complaint({ case: c, onSave, today = localToday() }: Props) {
  const phrases = useLang()
  const { t } = phrases
  const [step, setStep] = useState<'offer' | 'fields' | 'draft'>('offer')
  const [fields, setFields] = useLetterFields(c, onSave)
  const [draft, setDraft] = useState('')
  const [sentOn, setSentOn] = useState(today)
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null)
  const reason = complaintReason(c, today)
  if (!reason) return null
  const toOffice = reason === 'unsettled'
  // The first visit, because the complaint may have gone before a later one.
  const visitedOn = c.visits.map(v => v.date).sort()[0]
  // The date picker's own limits don't stop a date that is typed in.
  const sentOnOk = sentOn >= visitedOn && sentOn <= today
  const office = complaintOffice(fields.bank ?? '')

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
      {toOffice ? (
        <SendEmail
          draft={draft}
          suggested={office?.email ?? null}
          page={office?.page}
          hint={office?.email
            ? 'Ye email bank ki apni website se hai. Bhejne se pehle wahan dekh lijiye.'
            : 'Sahi email ya form bank ki website par dekhiye.'}
        />
      ) : (
        <SendEmail
          draft={draft}
          suggested={branchEmail(fields.ifsc ?? '')}
          hint={branchEmail(fields.ifsc ?? '')
            ? 'Ye email bank ke apne tareeke se bana hai. Bhejne se pehle branch se pooch lijiye.'
            : 'Branch ka sahi email branch se pooch lijiye.'}
        />
      )}
      <button className="choice" onClick={copy}>{t(copied === 'yes' ? 'Copy ho gaya' : 'Copy kijiye')}</button>
      {copied === 'failed' && <p role="status">{t('Copy nahi hua. Text ko chunkar khud copy kijiye.')}</p>}
      {!toOffice && (
        <div className="tight">
          <label className={css.field}>
            {t('Complaint kis din bheji?')}
            <input type="date" value={sentOn} min={visitedOn} max={today} onChange={e => setSentOn(e.target.value)} />
          </label>
          {!sentOnOk && (
            <p className="warn" role="status">
              {t('Date {from} se aaj tak ki honi chahiye.', { from: phrases.date(visitedOn) })}
            </p>
          )}
          <button className="choice" disabled={!sentOnOk} onClick={() => onSave({ ...c, complaintSentOn: sentOn })}>
            {t('Maine bank ko bhej di')}<small>{t('Isi date se 30 din gine jayenge')}</small>
          </button>
        </div>
      )}
      <button className="quiet" onClick={() => setStep('fields')}>{t('Details badliye')}</button>
    </section>
  )
}
