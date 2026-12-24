'use client'
import { useEffect, useState } from 'react'
import { Answer } from '@/components/Answer'
import { Checks } from '@/components/Checks'
import { Complaint } from '@/components/Complaint'
import { DueDate } from '@/components/DueDate'
import { Letter } from '@/components/Letter'
import { RefusalList } from '@/components/RefusalList'
import { VisitResult } from '@/components/VisitResult'
import { finishCase, toggleTask } from '@/lib/case'
import { caseLink } from '@/lib/case-link'
import { checkEligibility, getErrand } from '@/lib/eligibility'
import { release } from '@/lib/format'
import { getCards } from '@/lib/rules'
import { deleteCase, loadCases, openCase, saveCase } from '@/lib/store'
import type { Case, ErrandId } from '@/lib/types'

export function CaseView({ id }: { id: string }) {
  const [c, setCase] = useState<Case | null | undefined>(undefined)
  const [answering, setAnswering] = useState(false)
  const [refused, setRefused] = useState(false)
  const [open, setOpen] = useState<'letter' | 'visit' | null>(null)

  useEffect(() => {
    const found = loadCases().find(x => x.id === id) ?? null
    setCase(found)
    setAnswering(found?.bankType === 'unknown')
  }, [id])

  if (c === undefined) return null
  if (c === null) {
    return (
      <div className="stack">
        <h1>Ye kaam is phone mein nahi mila</h1>
        <a href="#">Naya kaam shuru kijiye</a>
      </div>
    )
  }

  function update(next: Case) {
    saveCase(next)
    setCase(next)
  }
  function switchTo(errand: ErrandId) {
    window.location.hash = caseLink(openCase(errand, new Date()).id)
  }

  const errand = getErrand(c.errand)
  const verdict = checkEligibility(c.errand, c.bankType, c.answers)
  const cards = getCards(c.errand, { release, answers: c.answers })
  const card = cards.find(x => x.id === c.current?.cardId)

  return (
    <div className="stack">
      <a href="#">Sabhi kaam</a>
      <header className="tight">
        <h1>{errand.title}</h1>
        <p className="soft">{errand.subtitle}</p>
      </header>

      {answering ? (
        <Checks case={c} onDone={next => { update(next); setAnswering(false) }} />
      ) : verdict.status === 'switch' ? (
        <section className="stack">
          <p>Pehle band account chalu karana hoga. KYC update usi kaam ka hissa hai.</p>
          <button className="primary" onClick={() => switchTo(verdict.to)}>Band account wala kaam kholiye</button>
          <button className="quiet" onClick={() => setAnswering(true)}>Jawab badliye</button>
        </section>
      ) : verdict.status !== 'ok' ? (
        <section className="stack">
          <p className="say">{verdict.message}</p>
          {verdict.status !== 'not-covered' && <Papers case={c} update={update} />}
          <button className="quiet" onClick={() => setAnswering(true)}>Jawab badliye</button>
        </section>
      ) : open === 'letter' ? (
        <>
          <Letter case={c} />
          <button className="quiet" onClick={() => setOpen(null)}>Kaam par wapas</button>
        </>
      ) : open === 'visit' ? (
        <>
          <VisitResult case={c} onSave={next => { update(next); setOpen(null); setRefused(false) }} />
          <button className="quiet" onClick={() => setOpen(null)}>Kaam par wapas</button>
        </>
      ) : card ? (
        <>
          <Answer card={card} speaker={c.speaker} onBack={() => { update({ ...c, current: null }); setRefused(true) }} />
          <button className="choice" onClick={() => setOpen('letter')}>Letter banaiye</button>
          <button className="choice" onClick={() => setOpen('visit')}>Branch mein kya hua?</button>
        </>
      ) : refused ? (
        <RefusalList
          errand={c.errand}
          cards={cards}
          onConfirm={(cardId, heard) => update({ ...c, current: { cardId, heard } })}
          onSwitch={switchTo}
          onBack={() => setRefused(false)}
        />
      ) : (
        <section className="stack">
          {c.status === 'done' && <p className="say">Ye kaam poora ho gaya.</p>}
          <DueDate case={c} />
          <Complaint case={c} onSave={update} />
          <Papers case={c} update={update} />
          <button className="primary" onClick={() => setRefused(true)}>Clerk ne mana kiya</button>
          <button className="choice" onClick={() => setOpen('letter')}>Letter banaiye</button>
          <button className="choice" onClick={() => setOpen('visit')}>Branch mein kya hua?</button>
          {c.status === 'open' && (
            <button className="choice" onClick={() => update(finishCase(c))}>Kaam poora ho gaya</button>
          )}
          <button className="quiet" onClick={() => setAnswering(true)}>Jawab badliye</button>
        </section>
      )}
      <DeleteCase onDelete={() => { deleteCase(c.id); window.location.hash = '' }} />
    </div>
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
