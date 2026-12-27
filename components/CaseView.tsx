'use client'
import { useEffect, useState } from 'react'
import { Answer } from '@/components/Answer'
import { Checks } from '@/components/Checks'
import { Complaint } from '@/components/Complaint'
import { DueDate } from '@/components/DueDate'
import { Icon } from '@/components/Icon'
import { KeepAudio, KeepCases } from '@/components/KeepOffline'
import { LanguageButton, useLang } from '@/components/Language'
import { Letter } from '@/components/Letter'
import { RefusalList } from '@/components/RefusalList'
import { Steps } from '@/components/Steps'
import { VisitResult } from '@/components/VisitResult'
import { finishCase, reopenCase, toggleTask } from '@/lib/case'
import { caseLink, type CaseViewName } from '@/lib/case-link'
import { checkEligibility, getErrand } from '@/lib/eligibility'
import { release } from '@/lib/format'
import { letterClauses } from '@/lib/letter'
import { getCards } from '@/lib/rules'
import { bankView, stepOf } from '@/lib/steps'
import { deleteCase, loadCases, openCase, saveCase } from '@/lib/store'
import type { Case, ErrandId } from '@/lib/types'
import { useHeadingFocus } from '@/lib/use-heading-focus'

const canWriteLetter = (c: Case) => letterClauses(c, { release }).length > 0

export function CaseView({ id, view }: { id: string; view: CaseViewName }) {
  const { t, own } = useLang()
  const [c, setCase] = useState<Case | null | undefined>(undefined)
  useEffect(() => setCase(loadCases().find(x => x.id === id) ?? null), [id])
  const screen = useHeadingFocus<HTMLDivElement>(c ? view : '')

  if (c === undefined) return null
  if (c === null) {
    return (
      <div className="screen">
        <header className="bar">
          <div className="title">
            <h1>{t('Ye kaam is phone mein nahi mila')}</h1>
            <LanguageButton />
          </div>
        </header>
        <a href="#">{t('Naya kaam shuru kijiye')}</a>
      </div>
    )
  }
  const errand = getErrand(c.errand)
  const step = stepOf(view)
  const underway = c.status === 'open' && checkEligibility(c.errand, c.bankType, c.answers).status === 'ok'

  function update(next: Case) {
    saveCase(next)
    setCase(next)
  }
  return (
    <div className="screen">
      <header className="bar">
        <div className="title">
          <a href="#" aria-label={t('Sabhi kaam')}><Icon name="back" /></a>
          <h1>{own(errand.title)}</h1>
          <LanguageButton />
        </div>
        {underway && step ? (
          <Steps
            current={step}
            links={{
              papers: caseLink(id),
              bank: caseLink(id, bankView(c)),
              letter: canWriteLetter(c) ? caseLink(id, 'letter') : undefined,
              date: caseLink(id, 'date'),
            }}
          />
        ) : <p>{own(errand.subtitle)}</p>}
      </header>
      <KeepCases />
      <div className="body" ref={screen}>
        <Screen case={c} view={view} update={update} />
      </div>
      {view === 'main' && <DeleteCase onDelete={() => { deleteCase(c.id); window.location.hash = '' }} />}
    </div>
  )
}

type ScreenProps = { case: Case; view: CaseViewName; update: (c: Case) => void }

function Screen({ case: c, view, update }: ScreenProps) {
  const { t, own } = useLang()
  const open = (next: CaseViewName) => { window.location.hash = caseLink(c.id, next) }
  /** Moves on without leaving the finished screen behind the Back button. */
  const replace = (next: CaseViewName) => window.location.replace(caseLink(c.id, next))
  const switchTo = (errand: ErrandId) => {
    window.location.hash = caseLink(openCase(errand, new Date()).id, 'questions')
  }
  const finish = () => { update(finishCase(c)); replace('main') }

  const verdict = checkEligibility(c.errand, c.bankType, c.answers)
  const cards = getCards(c.errand, { release, answers: c.answers })
  const card = cards.find(x => x.id === c.current?.cardId)
  const hasLetter = canWriteLetter(c)
  const changeAnswers = <button className="quiet" onClick={() => open('questions')}>{t('Jawab badliye')}</button>
  const done = <button className="choice" onClick={finish}>{t('Kaam ho gaya')}</button>

  if (view === 'questions') {
    const answered = c.bankType !== 'unknown'
    return (
      <>
        <Checks case={c} onDone={next => { update(next); replace('main') }} />
        {answered && <button className="quiet" onClick={() => replace('main')}>{t('Rehne dijiye')}</button>}
      </>
    )
  }
  if (verdict.status === 'switch') {
    return (
      <>
        <p>{t('Pehle band account chalu karna hoga. KYC update usi kaam ka hissa hai.')}</p>
        <button className="primary" onClick={() => switchTo(verdict.to)}>{t('Band account wala kaam kholiye')}</button>
        {changeAnswers}
      </>
    )
  }
  if (verdict.status !== 'ok') {
    return (
      <>
        <p className="say">{own(verdict.message)}</p>
        {verdict.status !== 'not-covered' && <Papers case={c} update={update} />}
        {changeAnswers}
      </>
    )
  }
  if (view === 'letter' && hasLetter) {
    return (
      <Letter case={c} onSave={update}>
        {c.status === 'open' && <button className="choice" onClick={() => open('date')}>{t('Letter de diya, aage badhiye')}</button>}
      </Letter>
    )
  }
  if (c.status === 'done') {
    return (
      <>
        <p className="say">{t('Ye kaam poora ho gaya.')}</p>
        {hasLetter && <button className="choice" onClick={() => open('letter')}>{t('Letter dekhiye')}</button>}
        <button className="quiet" onClick={() => update(reopenCase(c))}>{t('Phir se kholiye')}</button>
      </>
    )
  }
  if (view === 'visit' || (view === 'date' && c.visits.length === 0 && !c.complaintSentOn)) {
    return (
      <VisitResult case={c} onSave={next => {
        update(next)
        // A longer list of papers is the next thing to work on. Anything else leads to a date.
        replace(next.visits.at(-1)?.outcome === 'papers-missing' ? 'main' : 'date')
      }}>
        <div className="actions">{done}</div>
      </VisitResult>
    )
  }
  if (view === 'date') {
    return (
      <>
        <DueDate case={c} onSave={update} />
        <Complaint case={c} onSave={update} />
        <div className="actions">
          <button className="primary" onClick={() => open('visit')}>{t('Phir branch gaye? Bataiye kya hua')}</button>
          {done}
        </div>
      </>
    )
  }
  if (view === 'answer' && card) {
    return (
      <Answer card={card} speaker={c.speaker} onBack={() => replace('refusal')}>
        <button className="primary" onClick={() => open(hasLetter ? 'letter' : 'date')}>{t('Phir bhi mana kiya')}</button>
        {done}
      </Answer>
    )
  }
  if (view === 'refusal' || view === 'answer') {
    return (
      <RefusalList
        errand={c.errand}
        cards={cards}
        onConfirm={(cardId, heard) => { update({ ...c, current: { cardId, heard } }); replace('answer') }}
        onSwitch={switchTo}
        onBack={() => open('date')}
      />
    )
  }
  return (
    <>
      <KeepAudio cards={cards} speaker={c.speaker} />
      <Papers case={c} update={update} />
      <div className="actions">
        <p className="soft">{t('Bank mein mana karein, to yahan lautiye.')}</p>
        <button className="primary" onClick={() => open(bankView(c))}>{t('Ab bank mein hoon')}</button>
        {hasLetter && <button className="choice" onClick={() => open('letter')}>{t('Letter pehle se banaiye')}</button>}
      </div>
      {changeAnswers}
    </>
  )
}

function DeleteCase({ onDelete }: { onDelete: () => void }) {
  const { t } = useLang()
  const [asking, setAsking] = useState(false)
  if (!asking) return <button className="quiet" onClick={() => setAsking(true)}>{t('Ye kaam hataiye')}</button>
  return (
    <section className="tight">
      <p>{t('Ye kaam is phone se hamesha ke liye hat jayega.')}</p>
      <button className="choice" onClick={onDelete}>{t('Haan, hata dijiye')}</button>
      <button className="quiet" onClick={() => setAsking(false)}>{t('Rehne dijiye')}</button>
    </section>
  )
}

function Papers({ case: c, update }: { case: Case; update: (c: Case) => void }) {
  const { t, own } = useLang()
  return (
    <section className="tight">
      <h2>{t('Ye papers saath le jaiye')}</h2>
      <ul>
        {c.tasks.map(task => (
          <li key={task.id}>
            <label className="task">
              <input type="checkbox" checked={task.done} onChange={() => update(toggleTask(c, task.id))} />
              <span>{own(task.label)}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="soft">{t('Bank kuch aur maange, to uski likhi hui list maangiye.')}</p>
    </section>
  )
}
