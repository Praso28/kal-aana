'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Answer } from '@/components/Answer'
import { Icon } from '@/components/Icon'
import { KeepAudio } from '@/components/KeepOffline'
import { LanguageButton, useLang } from '@/components/Language'
import { RefusalList, type RefusalCopy } from '@/components/RefusalList'
import { Stamper } from '@/components/Stamper'
import { renderComplaint } from '@/lib/complaint'
import { addDays } from '@/lib/dates'
import { DEMO_FIELDS, demoCase, playableCards, playableErrands, refusedAgain } from '@/lib/demo'
import { getErrand, isConversion } from '@/lib/eligibility'
import { NOTHING_READY, UNCHECKED, release } from '@/lib/format'
import type { Key } from '@/lib/i18n'
import { letterClauses, renderLetter } from '@/lib/letter'
import { isClauseChecked } from '@/lib/rules'
import type { Case, ErrandId } from '@/lib/types'
import { useClearReturning } from '@/lib/use-clear-returning'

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
  const { t } = useLang()
  useClearReturning()
  const [c, setCase] = useState<Case | null>(null)
  const start = (errand: ErrandId) => setCase(demoCase(errand))

  return (
    <div className="screen">
      <header className="hero clerk">
        <div className="masthead">
          <Link href="/" aria-label={t('Sabhi kaam')}><Icon name="back" /></Link>
          <LanguageButton />
        </div>
        <div className="masthead">
          <h1>{t('Clerk aap baniye')}</h1>
          {!c && <Stamper />}
        </div>
        {!c && playable.length > 0 && <p className="lead">{t('Meena bank aayi hain. Kaam chuniye, phir unhe mana kijiye.')}</p>}
        <p><strong>Fictional family, simulated dates</strong> {t('Kahani banayi hui hai, dates asli nahi.')}</p>
      </header>
      {c ? <Play case={c} update={setCase} onSwitch={start} onRestart={() => setCase(null)} /> : <PickErrand onPick={start} />}
    </div>
  )
}

function PickErrand({ onPick }: { onPick: (errand: ErrandId) => void }) {
  const { t, own } = useLang()
  if (playable.length === 0) return <p className="say">{t(NOTHING_READY)}</p>
  return (
    <section className="tight">
      <h2>{t('Meena kaunsa kaam lekar aayin?')}</h2>
      <ul className="tiles">
        {playable.map(e => (
          <li key={e.id}>
            <button className="tile" onClick={() => onPick(e.id)}><Icon name={e.id} size="2.25rem" />{own(e.title)}</button>
          </li>
        ))}
      </ul>
    </section>
  )
}

type PlayProps = { case: Case; update: (c: Case) => void; onSwitch: (errand: ErrandId) => void; onRestart: () => void }

function Play({ case: c, update, onSwitch, onRestart }: PlayProps) {
  const { t, own } = useLang()
  // Every card is offered: the clerk's choice decides the family's situation, not the other way round.
  const cards = playableCards(c.errand, { release })
  const card = cards.find(x => x.id === c.current?.cardId)

  if (c.due) return <FollowUp case={c} due={c.due} onRestart={onRestart} />
  if (c.current && card) {
    const { cardId, heard } = c.current
    return (
      <Answer card={card} speaker={c.speaker} onBack={() => update({ ...c, current: null })} lead="Meena ka jawab">
        <button className="primary" onClick={() => update(refusedAgain(c, cardId, heard))}>{t('Phir bhi mana kijiye')}</button>
      </Answer>
    )
  }
  return (
    <>
      <KeepAudio cards={cards} speaker={c.speaker} />
      <p>{t('Meena ka kaam:')} <strong>{own(getErrand(c.errand).title)}</strong></p>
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
function story(c: Case, due: NonNullable<Case['due']>): Key {
  if (due.kind === 'suggested') return 'Meena ne letter jama kiya, phir bhi kaam nahi hua.'
  return isConversion(c)
    ? 'Meena ne letter jama kiya. Branch ne us par likh diya ki request mil gayi, phir bhi kaam nahi kiya.'
    : 'Meena ne letter jama kiya. Branch ne us par likh diya ki papers poore hain, phir bhi kaam nahi kiya.'
}

type FollowUpProps = { case: Case; due: NonNullable<Case['due']>; onRestart: () => void }

/** After the second refusal: the letter and its date, then the complaint that is ready once the date has passed. */
function FollowUp({ case: c, due, onRestart }: FollowUpProps) {
  const { t, own, date } = useLang()
  const [late, setLate] = useState(false)
  const lateDay = addDays(due.date, 1)
  const unchecked = !letterClauses(c, { release }).every(isClauseChecked) && <p className="warn">{t(UNCHECKED)}</p>

  const another = <button className="quiet" onClick={onRestart}>{t('Doosra kaam chuniye')}</button>

  return (
    <section className="stack">
      {late ? (
        <>
          <div className="tight">
            <h2>{date(lateDay)}</h2>
            <p>{t('Date nikal gayi, kaam nahi hua. Complaint taiyaar hai.')}</p>
          </div>
          {another}
          <p className="warn">{t('Draft hai, bheja nahi gaya')}</p>
          <p className="sheet letter" lang="en">{renderComplaint(c, c.visits.at(-1)!, DEMO_FIELDS, lateDay, { release })}</p>
          {unchecked}
        </>
      ) : (
        <>
          <p>{t(story(c, due))}</p>
          <div className="date">
            <p>{t('Agli date')}</p>
            <h2>{date(due.date)}</h2>
            <p>{own(due.label)}</p>
          </div>
          <details>
            <summary>{t('Letter padhiye')}</summary>
            <p className="sheet letter" lang="en">{renderLetter(c, DEMO_FIELDS, { release }).full}</p>
            {unchecked}
          </details>
          <button className="primary" onClick={() => setLate(true)}>{t('Jump ahead: date ke agle din par chaliye')}</button>
          {another}
        </>
      )}
    </section>
  )
}
