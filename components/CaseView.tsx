'use client'
import { useEffect, useState } from 'react'
import { Answer } from '@/components/Answer'
import { Checks } from '@/components/Checks'
import { Complaint } from '@/components/Complaint'
import { DueDate } from '@/components/DueDate'
import { KeepAudio } from '@/components/KeepOffline'
import { Letter } from '@/components/Letter'
import { RefusalList } from '@/components/RefusalList'
import { VisitResult } from '@/components/VisitResult'
import { finishCase, reopenCase, toggleTask } from '@/lib/case'
import { caseLink, type CaseViewName } from '@/lib/case-link'
import { checkEligibility, getErrand } from '@/lib/eligibility'
import { release } from '@/lib/format'
import { letterClauses } from '@/lib/letter'
import { getCards } from '@/lib/rules'
import { deleteCase, loadCases, openCase, saveCase } from '@/lib/store'
import type { Case, ErrandId } from '@/lib/types'
import { useHeadingFocus } from '@/lib/use-heading-focus'

export function CaseView({ id, view }: { id: string; view: CaseViewName }) {
  const [c, setCase] = useState<Case | null | undefined>(undefined)
  useEffect(() => setCase(loadCases().find(x => x.id === id) ?? null), [id])
  const screen = useHeadingFocus<HTMLDivElement>(c ? view : '')

  if (c === undefined) return null
  if (c === null) {
    return (
      <div className="stack">
        <h1>Ye kaam is phone mein nahi mila</h1>
        <a href="#">Naya kaam shuru kijiye</a>
      </div>
    )
  }
  const errand = getErrand(c.errand)

  function update(next: Case) {
    saveCase(next)
    setCase(next)
  }
  return (
    <div className="stack">
      <header className="bar">
        <a href="#">Sabhi kaam</a>
        <h1>{errand.title}</h1>
        <p className="soft">{errand.subtitle}</p>
      </header>
      <div className="stack" ref={screen}>
        <Screen case={c} view={view} update={update} />
      </div>
      {view === 'main' && <DeleteCase onDelete={() => { deleteCase(c.id); window.location.hash = '' }} />}
    </div>
  )
}

type ScreenProps = { case: Case; view: CaseViewName; update: (c: Case) => void }

function Screen({ case: c, view, update }: ScreenProps) {
  const open = (next: CaseViewName) => { window.location.hash = caseLink(c.id, next) }
  /** Moves on without leaving the finished screen behind the Back button. */
  const replace = (next: CaseViewName) => window.location.replace(caseLink(c.id, next))
  const switchTo = (errand: ErrandId) => {
    window.location.hash = caseLink(openCase(errand, new Date()).id, 'questions')
  }

  const verdict = checkEligibility(c.errand, c.bankType, c.answers)
  const cards = getCards(c.errand, { release, answers: c.answers })
  const card = cards.find(x => x.id === c.current?.cardId)
  const hasLetter = letterClauses(c, { release }).length > 0
  const changeAnswers = <button className="quiet" onClick={() => open('questions')}>Jawab badliye</button>
  const backToCase = <button className="quiet" onClick={() => replace('main')}>Kaam par wapas</button>

  if (view === 'questions') {
    const answered = c.bankType !== 'unknown'
    return (
      <>
        <Checks case={c} onDone={next => { update(next); replace('main') }} />
        {answered && <button className="quiet" onClick={() => replace('main')}>Rehne dijiye</button>}
      </>
    )
  }
  if (verdict.status === 'switch') {
    return (
      <>
        <p>Pehle band account chalu karana hoga. KYC update usi kaam ka hissa hai.</p>
        <button className="primary" onClick={() => switchTo(verdict.to)}>Band account wala kaam kholiye</button>
        {changeAnswers}
      </>
    )
  }
  if (verdict.status !== 'ok') {
    return (
      <>
        <p className="say">{verdict.message}</p>
        {verdict.status !== 'not-covered' && <Papers case={c} update={update} />}
        {changeAnswers}
      </>
    )
  }
  if (view === 'letter' && hasLetter) return <><Letter case={c} />{backToCase}</>
  if (view === 'visit') {
    return <><VisitResult case={c} onSave={next => { update(next); replace('main') }} />{backToCase}</>
  }
  if (view === 'refusal') {
    return (
      <RefusalList
        errand={c.errand}
        cards={cards}
        onConfirm={(cardId, heard) => { update({ ...c, current: { cardId, heard } }); replace('answer') }}
        onSwitch={switchTo}
        onBack={() => replace('main')}
      />
    )
  }
  if (view === 'answer' && card) {
    return (
      <>
        <Answer card={card} speaker={c.speaker} onBack={() => replace('refusal')} />
        {hasLetter && <button className="choice" onClick={() => open('letter')}>Letter banaiye</button>}
        <button className="choice" onClick={() => open('visit')}>Branch mein kya hua?</button>
        {backToCase}
      </>
    )
  }
  if (c.status === 'done') {
    return (
      <>
        <p className="say">Ye kaam poora ho gaya.</p>
        {hasLetter && <button className="choice" onClick={() => open('letter')}>Letter dekhiye</button>}
        <button className="quiet" onClick={() => update(reopenCase(c))}>Phir se kholiye</button>
      </>
    )
  }
  return (
    <>
      <KeepAudio cards={cards} speaker={c.speaker} />
      <DueDate case={c} />
      <Complaint case={c} onSave={update} />
      {card && (
        <button className="stamp" onClick={() => open('answer')}>
          {card.clerkLine}<small>Iska jawab phir se dekhiye</small>
        </button>
      )}
      <Papers case={c} update={update} />
      <button className="primary" onClick={() => open('refusal')}>Clerk ne mana kiya</button>
      <div className="tight">
        {hasLetter && <button className="choice" onClick={() => open('letter')}>Letter banaiye</button>}
        <button className="choice" onClick={() => open('visit')}>Branch mein kya hua?</button>
        <button className="choice" onClick={() => update(finishCase(c))}>Kaam poora ho gaya</button>
      </div>
      {changeAnswers}
    </>
  )
}

function DeleteCase({ onDelete }: { onDelete: () => void }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <button className="quiet" onClick={() => setAsking(true)}>Ye kaam hataiye</button>
  return (
    <section className="tight">
      <p>Ye kaam is phone se hamesha ke liye hat jayega.</p>
      <button className="choice" onClick={onDelete}>Haan, hata dijiye</button>
      <button className="quiet" onClick={() => setAsking(false)}>Rehne dijiye</button>
    </section>
  )
}

function Papers({ case: c, update }: { case: Case; update: (c: Case) => void }) {
  return (
    <section className="tight">
      <h2>Ye kaagaz le jaiye</h2>
      <ul className="ledger">
        {c.tasks.map(t => (
          <li key={t.id}>
            <label className="task">
              <input type="checkbox" checked={t.done} onChange={() => update(toggleTask(c, t.id))} />
              <span>{t.label}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="soft">Bank kuch aur bhi maang sakta hai. Wo list likh kar maangiye.</p>
    </section>
  )
}
