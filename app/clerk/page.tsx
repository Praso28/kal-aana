'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Answer } from '@/components/Answer'
import { RefusalList } from '@/components/RefusalList'
import { demoCase, refusedAgain } from '@/lib/demo'
import { errands, getErrand } from '@/lib/eligibility'
import { release } from '@/lib/format'
import { getCard, getCards } from '@/lib/rules'
import type { Case, ErrandId } from '@/lib/types'

const playable = errands.filter(e => getCards(e.id, { release }).length > 0)

const longDate = (date: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(date))

/** Someone plays the clerk for a made-up family. Nothing here is saved. */
export default function ClerkPage() {
  const [c, setCase] = useState<Case | null>(null)
  const start = (errand: ErrandId) => setCase(demoCase(errand))

  return (
    <div className="stack">
      <Link href="/">Sabhi kaam</Link>
      <header className="tight">
        <h1>Clerk aap baniye</h1>
        <p className="warn">Fictional family, simulated dates</p>
      </header>
      {c ? <Play case={c} update={setCase} onSwitch={start} onRestart={() => setCase(null)} /> : <PickErrand onPick={start} />}
    </div>
  )
}

function PickErrand({ onPick }: { onPick: (errand: ErrandId) => void }) {
  return (
    <section className="tight">
      <p>Meena bank aayi hain. Kaam chuniye, phir unhe mana kijiye.</p>
      <ul className="ledger">
        {playable.map(e => (
          <li key={e.id}>
            <button className="row" onClick={() => onPick(e.id)}>
              <strong>{e.title}</strong>
              <span className="soft">{e.subtitle}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

type PlayProps = { case: Case; update: (c: Case) => void; onSwitch: (errand: ErrandId) => void; onRestart: () => void }

function Play({ case: c, update, onSwitch, onRestart }: PlayProps) {
  const card = c.current && getCard(c.current.cardId)

  if (c.due) {
    return (
      <section className="stack">
        <p className="stamp">Phir bhi mana kar diya</p>
        <p>Meena ne letter jama kiya. Branch ne us par likh diya ki kaagaz poore hain.</p>
        <div className="sheet">
          <h2>{longDate(c.due.date)}</h2>
          <p>{c.due.label}</p>
        </div>
        <button className="quiet" onClick={onRestart}>Doosra kaam chuniye</button>
      </section>
    )
  }
  if (c.current && card) {
    const { cardId, heard } = c.current
    return (
      <>
        <Answer card={card} speaker={c.speaker} onBack={() => update({ ...c, current: null })} />
        <button className="primary" onClick={() => update(refusedAgain(c, cardId, heard))}>Phir bhi mana kijiye</button>
      </>
    )
  }
  return (
    <>
      <h2>{getErrand(c.errand).title}</h2>
      <RefusalList
        key={c.id}
        errand={c.errand}
        onConfirm={(cardId, heard) => update({ ...c, current: { cardId, heard } })}
        onSwitch={onSwitch}
        onBack={onRestart}
      />
    </>
  )
}
