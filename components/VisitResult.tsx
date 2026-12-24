'use client'
import { useState } from 'react'
import { applyVisit } from '@/lib/case'
import { localToday } from '@/lib/dates'
import { isConversion } from '@/lib/eligibility'
import { longDate } from '@/lib/format'
import { MASK, redact } from '@/lib/redact'
import type { Case, Visit } from '@/lib/types'
import { VisitNote } from '@/lib/visit-note'
import css from './fields.module.css'

type Outcome = Visit['outcome']
type Props = { case: Case; onSave: (c: Case) => void; today?: string }

const OUTCOMES: [Outcome, string][] = [
  ['accepted', 'Kaagaz le liye'],
  ['papers-missing', 'Aur kaagaz maange'],
  ['no-receipt', 'Receipt nahi di'],
  ['refused', 'Mana kar diya'],
]

type Proof = { confirm: string; askDate: string; ifNone: string; /** The first date the rule covers. */ earliest?: string }

/** The written proof that starts RBI's days for this errand, or null when this visit can't start them. */
function proofFor(c: Case, outcome: Outcome): Proof | null {
  if (c.errand === 'property-papers') {
    return {
      confirm: 'Mere paas likha hua hai ki loan poora chuk gaya ya settle ho gaya',
      askDate: 'Loan kis tareekh ko poora chuka ya settle hua?',
      earliest: '2023-11-01',
      ifNone: 'Likha hua na ho, to bank se loan closure letter maangiye.',
    }
  }
  if (outcome !== 'accepted') return null
  const fromBank = {
    askDate: 'Us par kaunsi tareekh hai?',
    ifNone: 'Likha hua na mile, to letter ka neeche wala hissa bharwa lijiye.',
  }
  if (isConversion(c)) return { ...fromBank, confirm: 'Bank ne likh kar diya hai ki meri request mil gayi' }
  if (c.errand === 'dormant' || c.errand === 'late-parent') {
    return { ...fromBank, confirm: 'Bank ne likh kar diya hai ki saare kaagaz poore hain' }
  }
  return null
}

/** One readable paragraph the user can correct before saving. */
function noteText(note: VisitNote): string {
  const parts = [note.whatWasSaid]
  if (note.papersOffered.length > 0) parts.push(`Maine ye diya: ${note.papersOffered.join(', ')}.`)
  if (note.staffRole) parts.push(`Kisse baat hui: ${note.staffRole}.`)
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

export function VisitResult({ case: c, onSave, today = localToday() }: Props) {
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [date, setDate] = useState(today)
  const [heard, setHeard] = useState('')
  const [missing, setMissing] = useState('')
  const [proofDate, setProofDate] = useState<string | null>(null)
  const [helper, setHelper] = useState<'idle' | 'working' | 'failed'>('idle')

  function choose(value: Outcome) {
    setOutcome(value)
    const turnedAway = value === 'refused' || value === 'no-receipt'
    setHeard(turnedAway ? c.current?.heard ?? '' : '')
  }

  if (!outcome) {
    return (
      <section className="stack">
        <h2>Branch mein kya hua?</h2>
        {OUTCOMES.map(([value, label]) => (
          <button key={value} className="choice" onClick={() => choose(value)}>{label}</button>
        ))}
      </section>
    )
  }

  const papers = missing.split('\n').map(line => line.trim()).filter(Boolean)
  const proof = proofFor(c, outcome)
  // The date picker's own limit doesn't stop a date that is typed in.
  const isPast = (day: string) => day !== '' && day <= today
  const tooEarly = Boolean(proof?.earliest && proofDate && proofDate < proof.earliest)
  const datesOk = isPast(date) && (proofDate === null || isPast(proofDate))
  const incomplete = !datesOk || tooEarly || (outcome === 'papers-missing' && papers.length === 0)

  async function tidy() {
    setHelper('working')
    const note = await requestNote(heard)
    if (note) setHeard(noteText(note))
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
      <h2>{OUTCOMES.find(([value]) => value === outcome)![1]}</h2>
      <label className={css.field}>
        Kis din gaye the?
        <input type="date" value={date} max={today} onChange={e => setDate(e.target.value)} />
      </label>

      {outcome === 'papers-missing' && (
        <label className={css.field}>
          Kaunse kaagaz maange?
          <textarea value={missing} onChange={e => setMissing(e.target.value)} />
          <small>Har line mein ek kaagaz. Ye aapki list mein jud jayenge.</small>
        </label>
      )}

      {proof && (
        <div className="tight">
          <label className={css.confirm}>
            <input
              type="checkbox" checked={proofDate !== null}
              onChange={e => setProofDate(e.target.checked ? date : null)}
            />
            <span>{proof.confirm}</span>
          </label>
          {proofDate !== null ? (
            <label className={css.field}>
              {proof.askDate}
              <input type="date" value={proofDate} min={proof.earliest} max={today} onChange={e => setProofDate(e.target.value)} />
            </label>
          ) : (
            <p className="soft">RBI ke din tabhi se gine jaate hain. {proof.ifNone}</p>
          )}
        </div>
      )}

      <div className="tight">
        <label className={css.field}>
          Kya baat hui? Apne shabdon mein likhiye
          <textarea
            value={heard} maxLength={2000} disabled={helper === 'working'}
            onChange={e => { setHeard(e.target.value); setHelper('idle') }}
          />
        </label>
        <button className="quiet" disabled={!heard.trim() || helper === 'working'} onClick={tidy}>
          {helper === 'working' ? 'Likh rahe hain...' : 'Ise chhota aur saaf likh dijiye'}
        </button>
        <p className="soft" role="status">
          {helper === 'failed'
            ? 'Abhi nahi ho paya. Aapka likha hua waisa hi hai.'
            : 'Ye dabane par aapka likha hua AI service ko jaata hai. Lambe number pehle hata diye jaate hain.'}
        </p>
      </div>

      {heard.includes(MASK) && (
        <p className="warn">Jahan {MASK} likha hai, wahan sahi tareekh ya rakam khud bhar dijiye.</p>
      )}
      {!datesOk && <p className="warn" role="status">Tareekh aaj ki ya usse pehle ki honi chahiye.</p>}
      {tooEarly && (
        <p className="warn" role="status">
          Ye niyam tabhi lagta hai jab loan {longDate(proof!.earliest!)} ya uske baad chuka ho.
        </p>
      )}
      <button className="primary" disabled={incomplete} onClick={save}>Save kijiye</button>
      <button className="quiet" onClick={() => { setOutcome(null); setProofDate(null) }}>Wapas</button>
    </section>
  )
}
