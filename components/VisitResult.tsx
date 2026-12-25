'use client'
import { useRef, useState, type ReactNode } from 'react'
import { useLang } from '@/components/Language'
import { applyVisit } from '@/lib/case'
import { localToday } from '@/lib/dates'
import { isConversion } from '@/lib/eligibility'
import type { Key, Phrases } from '@/lib/i18n'
import { MASK, redact } from '@/lib/redact'
import type { Case, Visit } from '@/lib/types'
import { VisitNote } from '@/lib/visit-note'
import css from './fields.module.css'

type Outcome = Visit['outcome']
type Props = { case: Case; onSave: (c: Case) => void; today?: string; /** Shown until an outcome is chosen. */ children?: ReactNode }

const OUTCOMES: [Outcome, Key][] = [
  ['accepted', 'Papers le liye'],
  ['papers-missing', 'Aur papers maange'],
  ['no-receipt', 'Receipt nahi di'],
  ['refused', 'Mana kar diya'],
]

type Proof = { confirm: Key; askDate: Key; ifNone: Key; /** The first date the rule covers. */ earliest?: string }

/** The written proof that starts RBI's days for this errand, or null when this visit can't start them. */
function proofFor(c: Case, outcome: Outcome): Proof | null {
  if (c.errand === 'property-papers') {
    return {
      confirm: 'Mere paas likha hua hai ki loan poora chuk gaya ya settle ho gaya',
      askDate: 'Loan kis date ko poora chuka ya settle hua?',
      earliest: '2023-11-01',
      ifNone: 'Likha hua na ho, to bank se loan closure letter maangiye.',
    }
  }
  if (outcome !== 'accepted') return null
  const fromBank: Pick<Proof, 'askDate' | 'ifNone'> = {
    askDate: 'Us par kaunsi date hai?',
    ifNone: 'Likha hua na mile, to letter ka neeche wala hissa bharwa lijiye.',
  }
  if (isConversion(c)) return { ...fromBank, confirm: 'Bank ne likh kar diya hai ki meri request mil gayi' }
  if (c.errand === 'dormant' || c.errand === 'late-parent') {
    return { ...fromBank, confirm: 'Bank ne likh kar diya hai ki saare papers poore hain' }
  }
  return null
}

/** One readable paragraph the user can correct before saving. */
function noteText(note: VisitNote, { t }: Phrases): string {
  const parts = [note.whatWasSaid]
  if (note.papersOffered.length > 0) parts.push(t('Maine ye diya: {papers}.', { papers: note.papersOffered.join(', ') }))
  if (note.staffRole) parts.push(t('Kisse baat hui: {who}.', { who: note.staffRole }))
  return parts.join(' ')
}

async function requestNote(text: string): Promise<VisitNote | null> {
  try {
    const response = await fetch('/api/draft', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: redact(text) }),
    })
    if (!response.ok) return null
    return VisitNote.nullable().parse((await response.json()).visit)
  } catch {
    return null
  }
}

export function VisitResult({ case: c, onSave, today = localToday(), children }: Props) {
  const phrases = useLang()
  const { t, date: show } = phrases
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [date, setDate] = useState(today)
  const [typed, setTyped] = useState<string | null>(null)
  const [missing, setMissing] = useState('')
  const [proofDate, setProofDate] = useState<string | null>(null)
  const [helper, setHelper] = useState<'idle' | 'working' | 'failed'>('idle')
  const latestAsk = useRef(0)

  function choose(value: Outcome) {
    setOutcome(value)
    // An answer still on its way was for the note of the outcome chosen before.
    latestAsk.current++
    setHelper('idle')
  }

  if (!outcome) {
    return (
      <section className="body">
        <h2>{t('Branch mein kya hua?')}</h2>
        {OUTCOMES.map(([value, label]) => (
          <button key={value} className="choice" onClick={() => choose(value)}>{t(label)}</button>
        ))}
        {children}
      </section>
    )
  }

  // Until the user writes something, a refusal starts from what the clerk said.
  const turnedAway = outcome === 'refused' || outcome === 'no-receipt'
  const heard = typed ?? (turnedAway ? c.current?.heard ?? '' : '')
  const papers = missing.split('\n').map(line => line.trim()).filter(Boolean)
  const proof = proofFor(c, outcome)
  // The date picker's own limit doesn't stop a date that is typed in.
  const isPast = (day: string) => day !== '' && day <= today
  const tooEarly = Boolean(proof?.earliest && proofDate && proofDate < proof.earliest)
  const datesOk = isPast(date) && (proofDate === null || isPast(proofDate))
  const incomplete = !datesOk || tooEarly || (outcome === 'papers-missing' && papers.length === 0)

  async function tidy() {
    const ask = ++latestAsk.current
    setHelper('working')
    const note = await requestNote(heard)
    if (ask !== latestAsk.current) return
    if (note) setTyped(noteText(note, phrases))
    setHelper(note ? 'idle' : 'failed')
  }
  function save() {
    onSave(applyVisit(c, {
      date,
      cardId: c.current?.cardId ?? null,
      heard: heard.trim(),
      outcome: outcome!,
      missing: outcome === 'papers-missing' ? papers : [],
      papersCompleteOn: proof ? proofDate : null,
    }))
  }

  return (
    <section className="stack">
      <h2>{t(OUTCOMES.find(([value]) => value === outcome)![1])}</h2>
      <label className={css.field}>
        {t('Kis din gaye the?')}
        <input type="date" value={date} max={today} onChange={e => setDate(e.target.value)} />
      </label>

      {outcome === 'papers-missing' && (
        <label className={css.field}>
          {t('Kaunse papers maange?')}
          <textarea value={missing} onChange={e => setMissing(e.target.value)} />
          <small>{t('Har line mein ek paper. Ye aapki list mein jud jayenge.')}</small>
        </label>
      )}

      {proof && (
        <div className="tight">
          <label className={css.confirm}>
            <input
              type="checkbox" checked={proofDate !== null}
              onChange={e => setProofDate(e.target.checked ? date : null)}
            />
            <span>{t(proof.confirm)}</span>
          </label>
          {proofDate !== null ? (
            <label className={css.field}>
              {t(proof.askDate)}
              <input type="date" value={proofDate} min={proof.earliest} max={today} onChange={e => setProofDate(e.target.value)} />
            </label>
          ) : (
            <p className="soft">{t('RBI ke din tabhi se gine jaate hain.')} {t(proof.ifNone)}</p>
          )}
        </div>
      )}

      <div className="tight">
        <label className={css.field}>
          {t('Kya baat hui? Apne shabdon mein likhiye')}
          <textarea
            value={heard} maxLength={2000} disabled={helper === 'working'}
            onChange={e => { setTyped(e.target.value); setHelper('idle') }}
          />
        </label>
        <button className="quiet" disabled={!heard.trim() || helper === 'working'} onClick={tidy}>
          {t(helper === 'working' ? 'Likh rahe hain...' : 'Ise chhota aur saaf likh dijiye')}
        </button>
        <p className="soft" role="status">
          {t(helper === 'failed'
            ? 'Abhi nahi ho paya. Aapka likha hua waisa hi hai.'
            : 'Ye dabane par aapka likha hua AI service ko jaata hai. Lambe number pehle hata diye jaate hain.')}
        </p>
      </div>

      {heard.includes(MASK) && (
        <p className="warn">{t('Jahan {mask} likha hai, wahan sahi date ya rakam khud bhar dijiye.', { mask: MASK })}</p>
      )}
      {!datesOk && <p className="warn" role="status">{t('Date aaj ki ya usse pehle ki honi chahiye.')}</p>}
      {tooEarly && (
        <p className="warn" role="status">
          {t('Ye rule tabhi lagta hai jab loan {date} ya uske baad chuka ho.', { date: show(proof!.earliest!) })}
        </p>
      )}
      <button className="primary" disabled={incomplete} onClick={save}>{t('Save kijiye')}</button>
      <button className="quiet" onClick={() => { setOutcome(null); setProofDate(null) }}>{t('Wapas')}</button>
    </section>
  )
}
