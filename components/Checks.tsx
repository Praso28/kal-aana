'use client'
import { useState } from 'react'
import { useLang } from '@/components/Language'
import { answerChecks } from '@/lib/case'
import { getErrand } from '@/lib/eligibility'
import type { Answer, Answers, BankType, Case } from '@/lib/types'
import { useHeadingFocus } from '@/lib/use-heading-focus'

/** Asks one question at a time and stops as soon as an answer settles the outcome. */
export function Checks({ case: c, onDone }: { case: Case; onDone: (c: Case) => void }) {
  const { t, own } = useLang()
  const { checks } = getErrand(c.errand)
  const [bankType, setBankType] = useState<BankType | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [askSpeaker, setAskSpeaker] = useState(false)
  const check = checks.find(x => !(x.id in answers))
  const screen = useHeadingFocus<HTMLElement>(!bankType ? 'bank' : askSpeaker ? 'speaker' : check?.id ?? '')

  function finish(bank: BankType, given: Answers, speaker = c.speaker) {
    onDone({ ...answerChecks(c, bank, given), speaker })
  }
  function chooseBank(bank: BankType) {
    if (bank === 'commercial') setBankType(bank)
    else finish(bank, {})
  }
  function answer(id: string, value: Answer) {
    const next = { ...answers, [id]: value }
    const { stops } = checks.find(x => x.id === id)!
    if (stops && (value === 'unknown' || value === stops)) return finish('commercial', next)
    setAnswers(next)
    if (checks.some(x => !(x.id in next))) return
    if (c.errand === 'late-parent') setAskSpeaker(true)
    else finish('commercial', next)
  }

  if (!bankType) {
    return (
      <section className="stack" ref={screen}>
        <h2>{t('Kaunsa bank hai?')}</h2>
        <button className="choice" onClick={() => chooseBank('commercial')}>
          {t('SBI, PNB, HDFC, ICICI jaisa bank')}<small>{t('Commercial bank, sarkari ya private')}</small>
        </button>
        <button className="choice" onClick={() => chooseBank('other')}>
          {t('Co-operative, gramin ya small finance bank')}<small>{t('Payments bank aur loan company bhi')}</small>
        </button>
        <button className="choice" onClick={() => chooseBank('unknown')}>{t('Pata nahi')}</button>
      </section>
    )
  }
  if (askSpeaker) {
    return (
      <section className="stack" ref={screen}>
        <h2>{t('Nominee kaun hai?')}</h2>
        <button className="choice" onClick={() => finish('commercial', answers, 'self')}>{t('Main khud')}</button>
        <button className="choice" onClick={() => finish('commercial', answers, 'relative')}>{t('Mere ghar se koi aur')}</button>
      </section>
    )
  }
  if (!check) return null
  return (
    <section className="stack" ref={screen}>
      <h2>{own(check.ask)}</h2>
      <button className="choice" onClick={() => answer(check.id, 'yes')}>{t('Haan')}</button>
      <button className="choice" onClick={() => answer(check.id, 'no')}>{t('Nahi')}</button>
      {check.stops && (
        <button className="choice" onClick={() => answer(check.id, 'unknown')}>{t('Pata nahi')}</button>
      )}
    </section>
  )
}
