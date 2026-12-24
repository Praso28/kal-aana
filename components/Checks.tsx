'use client'
import { useState } from 'react'
import { answerChecks } from '@/lib/case'
import { getErrand } from '@/lib/eligibility'
import type { Answer, Answers, BankType, Case } from '@/lib/types'

/** Asks one question at a time and stops as soon as an answer settles the outcome. */
export function Checks({ case: c, onDone }: { case: Case; onDone: (c: Case) => void }) {
  const { checks } = getErrand(c.errand)
  const [bankType, setBankType] = useState<BankType | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [askSpeaker, setAskSpeaker] = useState(false)

  function finish(bank: BankType, given: Answers, speaker = c.speaker) {
    onDone({ ...answerChecks(c, bank, given), speaker })
  }
  function chooseBank(bank: BankType) {
    if (bank === 'commercial') setBankType(bank)
    else finish(bank, {})
  }
  function answer(id: string, value: Answer) {
    const next = { ...answers, [id]: value }
    const check = checks.find(x => x.id === id)!
    if (check.stops && (value === 'unknown' || value === check.stops)) return finish('commercial', next)
    setAnswers(next)
    if (checks.some(x => !(x.id in next))) return
    if (c.errand === 'late-parent') setAskSpeaker(true)
    else finish('commercial', next)
  }

  if (!bankType) {
    return (
      <section className="stack">
        <h2>Kaunsa bank hai?</h2>
        <button className="choice" onClick={() => chooseBank('commercial')}>
          SBI, PNB, HDFC, ICICI jaisa bank<small>Commercial bank, sarkari ya private</small>
        </button>
        <button className="choice" onClick={() => chooseBank('other')}>
          Co-operative, gramin ya small finance bank<small>Payments bank aur loan company bhi</small>
        </button>
        <button className="choice" onClick={() => chooseBank('unknown')}>Pata nahi</button>
      </section>
    )
  }
  if (askSpeaker) {
    return (
      <section className="stack">
        <h2>Nominee kaun hai?</h2>
        <button className="choice" onClick={() => finish('commercial', answers, 'self')}>Main khud</button>
        <button className="choice" onClick={() => finish('commercial', answers, 'relative')}>Mere ghar se koi aur</button>
      </section>
    )
  }
  const check = checks.find(x => !(x.id in answers))!
  return (
    <section className="stack">
      <h2>{check.ask}</h2>
      <button className="choice" onClick={() => answer(check.id, 'yes')}>Haan</button>
      <button className="choice" onClick={() => answer(check.id, 'no')}>Nahi</button>
      {check.stops && (
        <button className="choice" onClick={() => answer(check.id, 'unknown')}>Pata nahi</button>
      )}
    </section>
  )
}
