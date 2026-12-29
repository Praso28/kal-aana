'use client'
import { useLayoutEffect, useState } from 'react'
import { Icon } from '@/components/Icon'
import { IphoneHint } from '@/components/IphoneHint'
import { LanguageButton, useLang } from '@/components/Language'
import { caseLink, newLink } from '@/lib/case-link'
import { playableErrands } from '@/lib/demo'
import { errands, getErrand } from '@/lib/eligibility'
import { NOTHING_READY, release } from '@/lib/format'
import { getCards } from '@/lib/rules'
import { resumeView } from '@/lib/steps'
import { loadCases } from '@/lib/store'
import type { Case } from '@/lib/types'

const available = errands.filter(e => getCards(e.id, { release }).length > 0)
const hasDemo = playableErrands({ release }).length > 0

export function Home() {
  const { t } = useLang()
  const [cases, setCases] = useState<Case[]>([])
  // Before the first paint, so saved cases don't push the page down.
  useLayoutEffect(() => setCases(loadCases()), [])
  const returning = cases.length > 0

  return (
    <div className="screen">
      <header className="hero">
        <div className="masthead">
          <h1>{t('Kal Aana')}</h1>
          <LanguageButton />
        </div>
        {available.length > 0 && <h2 className="ask">{t(returning ? 'Aapke kaam' : 'Bank ka kaunsa kaam atka hai?')}</h2>}
      </header>

      {returning && <ul className="ledger">{cases.map(c => <CaseRow key={c.id} case={c} />)}</ul>}

      {available.length === 0 ? <p className="say">{t(NOTHING_READY)}</p> : (
        <section className="stack errands">
          {returning && <h2>{t('Naya kaam')}</h2>}
          <Tiles />
        </section>
      )}

      <footer className="actions">
        <IphoneHint returning={returning} />
        {hasDemo && (
          <a className="invite" href="/clerk">
            <span><strong>{t('Clerk aap baniye')}</strong> {t('Mana karke dekhiye, app kya jawab deti hai')}</span>
            <Icon name="go" />
          </a>
        )}
        <p className="soft">{t('Jawab RBI ke likhe rules se aate hain. Ye kanooni salah nahi hai.')}</p>
        <p className="soft">{t('Aapke kaam isi phone mein save hote hain. Clerk ki baat jo aap bolte ya likhte hain, wo rule dhoondhne ke liye bheji jaati hai. Visit ka note tabhi bheja jaata hai jab aap use saaf karne ko kahein.')}</p>
      </footer>
    </div>
  )
}

function Tiles() {
  const { own } = useLang()
  return (
    <ul className="tiles">
      {available.map(e => (
        <li key={e.id}>
          <a className="tile" href={newLink(e.id)}><Icon name={e.id} size="2.25rem" />{own(e.title)}</a>
        </li>
      ))}
    </ul>
  )
}

function CaseRow({ case: c }: { case: Case }) {
  const { t, own, date } = useLang()
  const progress = c.status === 'done' ? t('Poora ho gaya')
    : c.due ? t('Chal raha hai. Agli date {date}', { date: date(c.due.date) })
    : t('Chal raha hai')
  return (
    <li>
      <a className="row" href={caseLink(c.id, resumeView(c))}>
        <span><strong>{own(getErrand(c.errand).title)}</strong> <span className="soft">{progress}</span></span>
        <Icon name="go" />
      </a>
    </li>
  )
}
