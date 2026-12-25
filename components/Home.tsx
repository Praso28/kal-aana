'use client'
import { useEffect, useState } from 'react'
import { Stamper } from '@/components/Stamper'
import { caseLink } from '@/lib/case-link'
import { playableCards, playableErrands } from '@/lib/demo'
import { errands, getErrand } from '@/lib/eligibility'
import { NOTHING_READY, UNCHECKED, clauseLabel, release } from '@/lib/format'
import { getCards } from '@/lib/rules'
import { loadCases, openCase } from '@/lib/store'
import type { Card, Case, ErrandId } from '@/lib/types'

const available = errands.filter(e => getCards(e.id, { release }).length > 0)
/** Shows a new visitor what the app does. The charge refusal needs no explaining, so it goes first. */
const offered = available.flatMap(e => getCards(e.id, { release }))
const example = offered.find(card => card.id === 'dormant-charge') ?? offered[0]
const hasDemo = playableErrands({ release }).length > 0

export function Home() {
  const [cases, setCases] = useState<Case[]>([])
  useEffect(() => setCases(loadCases()), [])

  function open(errand: ErrandId) {
    window.location.hash = caseLink(openCase(errand, new Date()).id, 'questions')
  }

  return (
    <div className="stack">
      <header className="hero">
        <div className="masthead">
          <h1>Kal Aana</h1>
          <Stamper />
        </div>
        <p className="lead">Bank ka kaam jo aap taalte aa rahe hain, use poora kijiye.</p>
        {cases.length === 0 && example && <Exchange card={example} />}
        {hasDemo && (
          <a className="invite" href="/clerk">
            <strong>Clerk aap baniye</strong>
            <span>Mana karke dekhiye, app kya jawab deti hai</span>
          </a>
        )}
      </header>

      {cases.length > 0 && (
        <section className="tight">
          <h2>Aapke kaam</h2>
          <ul className="ledger">
            {cases.map(c => (
              <li key={c.id}>
                <a className="row" href={caseLink(c.id)}>
                  <strong>{getErrand(c.errand).title}</strong>
                  <span className="soft">{c.status === 'done' ? 'Poora ho gaya' : 'Chal raha hai'}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {available.length === 0 ? <p className="say">{NOTHING_READY}</p> : (
        <section className="tight">
          <h2>{cases.length > 0 ? 'Naya kaam' : 'Kaunsa kaam atka hai?'}</h2>
          <ul className="ledger">
            {available.map(e => (
              <li key={e.id}>
                <button className="row" onClick={() => open(e.id)}>
                  <strong>{e.title}</strong>
                  <span className="soft">{e.subtitle}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="soft">
        Jawab RBI ke likhe niyamon se aate hain. Ye kanooni salah nahi hai. Aapke kaam isi phone mein save hote hain. Clerk ki baat jo aap bolte ya likhte hain, wo niyam dhoondhne ke liye bheji jaati hai. Visit ka note tabhi bheja jaata hai jab aap use saaf karne ko kahein.
      </p>
    </div>
  )
}

function Exchange({ card }: { card: Card }) {
  const hasLetter = playableCards(card.errand, { release }).some(x => x.id === card.id)
  return (
    <div className="exchange">
      <p className="heard-line"><small>Clerk kahe</small>{card.clerkLine}</p>
      <div className="reply">
        <small>Aap kahiye</small>
        <p>{card.say.self}</p>
        <small>{clauseLabel(card)}</small>
        {!card.checkedBy && <small className="warn">{UNCHECKED}</small>}
      </div>
      {hasLetter && <p>Phir bhi na maane, to yahin letter banaiye.</p>}
    </div>
  )
}
