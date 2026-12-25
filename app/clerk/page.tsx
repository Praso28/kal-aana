'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Answer } from '@/components/Answer'
import { KeepAudio } from '@/components/KeepOffline'
import { RefusalList, type RefusalCopy } from '@/components/RefusalList'
import { Stamper } from '@/components/Stamper'
import { renderComplaint } from '@/lib/complaint'
import { addDays } from '@/lib/dates'
import { DEMO_FIELDS, demoCase, playableCards, playableErrands, refusedAgain } from '@/lib/demo'
import { getErrand, isConversion } from '@/lib/eligibility'
import { NOTHING_READY, UNCHECKED, longDate, release } from '@/lib/format'
import { letterClauses, renderLetter } from '@/lib/letter'
import { isClauseChecked } from '@/lib/rules'
import type { Case, ErrandId } from '@/lib/types'

const FOR_CLERK: RefusalCopy = {
  title: 'Meena ko kaise mana karenge?',
  hint: 'Ek jawab chuniye, ya apne shabdon mein mana kijiye.',
  hold: 'Dabaye rakhiye aur mana kijiye',
  holdNote: 'Jaise asli clerk bolte hain, waise boliye.',
  write: 'List mein nahi hai? Apna bahana likhiye',
  back: 'Doosra kaam chuniye',
}

const playable = playableErrands({ release })

/** Someone plays the clerk for a made-up family. Nothing here is saved. */
export default function ClerkPage() {
  const [c, setCase] = useState<Case | null>(null)
  const start = (errand: ErrandId) => setCase(demoCase(errand))

  return (
    <div className="stack">
      <header className="hero clerk">
        <Link href="/">Sabhi kaam</Link>
        <div className="masthead">
          <h1>Clerk aap baniye</h1>
          {!c && <Stamper />}
        </div>
        {!c && playable.length > 0 && <p className="lead">Meena bank aayi hain. Kaam chuniye, phir unhe mana kijiye.</p>}
        <p><strong>Fictional family, simulated dates</strong> Kahani banayi hui hai, tareekhein asli nahi.</p>
      </header>
      {c ? <Play case={c} update={setCase} onSwitch={start} onRestart={() => setCase(null)} /> : <PickErrand onPick={start} />}
    </div>
  )
}

function PickErrand({ onPick }: { onPick: (errand: ErrandId) => void }) {
  if (playable.length === 0) return <p className="say">{NOTHING_READY}</p>
  return (
    <section className="tight">
      <h2>Meena kaunsa kaam lekar aayin?</h2>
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
  // Every card is offered: the clerk's choice decides the family's situation, not the other way round.
  const cards = playableCards(c.errand, { release })
  const card = cards.find(x => x.id === c.current?.cardId)

  if (c.due) return <FollowUp case={c} due={c.due} onRestart={onRestart} />
  if (c.current && card) {
    const { cardId, heard } = c.current
    return (
      <Answer card={card} speaker={c.speaker} onBack={() => update({ ...c, current: null })} lead="Meena ka jawab">
        <button className="primary" onClick={() => update(refusedAgain(c, cardId, heard))}>Phir bhi mana kijiye</button>
      </Answer>
    )
  }
  return (
    <>
      <KeepAudio cards={cards} speaker={c.speaker} />
      <p>Meena ka kaam: <strong>{getErrand(c.errand).title}</strong></p>
      <RefusalList
        key={c.id}
        errand={c.errand}
        cards={cards}
        onConfirm={(cardId, heard) => update({ ...c, current: { cardId, heard } })}
        onSwitch={onSwitch}
        onBack={onRestart}
        copy={FOR_CLERK}
      />
    </>
  )
}

/** Says the branch wrote something only where that writing is what starts RBI's clock. */
function story(c: Case, due: NonNullable<Case['due']>): string {
  if (due.kind === 'suggested') return 'Meena ne letter jama kiya, phir bhi kaam nahi hua.'
  const noted = isConversion(c) ? 'request mil gayi' : 'kaagaz poore hain'
  return `Meena ne letter jama kiya. Branch ne us par likh diya ki ${noted}, phir bhi kaam nahi kiya.`
}

type FollowUpProps = { case: Case; due: NonNullable<Case['due']>; onRestart: () => void }

/** After the second refusal: the letter and its date, then the complaint that is ready once the date has passed. */
function FollowUp({ case: c, due, onRestart }: FollowUpProps) {
  const [late, setLate] = useState(false)
  const lateDay = addDays(due.date, 1)
  const unchecked = !letterClauses(c, { release }).every(isClauseChecked) && <p className="warn">{UNCHECKED}</p>

  const another = <button className="quiet" onClick={onRestart}>Doosra kaam chuniye</button>

  return (
    <section className="stack">
      {late ? (
        <>
          <div className="tight">
            <h2>{longDate(lateDay)}</h2>
            <p>Tareekh nikal gayi, kaam nahi hua. Shikayat taiyaar hai.</p>
          </div>
          {another}
          <p className="warn">Draft hai, bheja nahi gaya</p>
          <p className="sheet letter" lang="en">{renderComplaint(c, c.visits.at(-1)!, DEMO_FIELDS, lateDay, { release })}</p>
          {unchecked}
        </>
      ) : (
        <>
          <p>{story(c, due)}</p>
          <div className="sheet date">
            <p className="soft">Agli tareekh</p>
            <h2>{longDate(due.date)}</h2>
            <p>{due.label}</p>
          </div>
          <details>
            <summary>Letter padhiye</summary>
            <p className="sheet letter" lang="en">{renderLetter(c, DEMO_FIELDS, { release }).full}</p>
            {unchecked}
          </details>
          <button className="primary" onClick={() => setLate(true)}>Jump ahead: tareekh ke agle din par chaliye</button>
          {another}
        </>
      )}
    </section>
  )
}
