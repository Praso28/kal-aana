'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { newCase } from '@/lib/case'
import { errands, getErrand } from '@/lib/eligibility'
import { release } from '@/lib/format'
import { getCards } from '@/lib/rules'
import { loadCases, saveCase } from '@/lib/store'
import type { Case, ErrandId } from '@/lib/types'

const available = errands.filter(e => getCards(e.id, { release }).length > 0)

export default function Home() {
  const router = useRouter()
  const [cases, setCases] = useState<Case[]>([])
  useEffect(() => setCases(loadCases()), [])

  function open(errand: ErrandId) {
    const c = newCase(errand, new Date())
    saveCase(c)
    router.push(`/case/${c.id}`)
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
                <Link className="row" href={`/case/${c.id}`}>
                  <strong>{getErrand(c.errand).title}</strong>
                  <span className="soft">{c.status === 'done' ? 'Poora ho gaya' : 'Chal raha hai'}</span>
                </Link>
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

      <p className="soft">
        Jawab RBI ke likhe niyamon se aate hain. Ye kanooni salah nahi hai. Aapki jaankari isi phone mein rehti hai.
      </p>
    </div>
  )
}
