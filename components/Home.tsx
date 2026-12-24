'use client'
import { useEffect, useState } from 'react'
import { caseLink } from '@/lib/case-link'
import { errands, getErrand } from '@/lib/eligibility'
import { release } from '@/lib/format'
import { getCards } from '@/lib/rules'
import { loadCases, openCase } from '@/lib/store'
import type { Case, ErrandId } from '@/lib/types'

const available = errands.filter(e => getCards(e.id, { release }).length > 0)

export function Home() {
  const [cases, setCases] = useState<Case[]>([])
  useEffect(() => setCases(loadCases()), [])

  function open(errand: ErrandId) {
    window.location.hash = caseLink(openCase(errand, new Date()).id, 'questions')
  }

  return (
    <div className="stack">
      <header className="home">
        <h1>Kal Aana</h1>
        <p>Bank ka kaam jo aap taalte aa rahe hain, use poora kijiye.</p>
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

      <a href="/clerk">Clerk aap baniye: app ko aazmaiye</a>

      <p className="soft">
        Jawab RBI ke likhe niyamon se aate hain. Ye kanooni salah nahi hai. Aapke kaam isi phone mein save hote hain. Clerk ki baat jo aap bolte ya likhte hain, wo niyam dhoondhne ke liye bheji jaati hai. Visit ka note tabhi bheja jaata hai jab aap use saaf karne ko kahein.
      </p>
    </div>
  )
}
