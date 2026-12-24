'use client'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Answer } from '@/components/Answer'
import { Checks } from '@/components/Checks'
import { Complaint } from '@/components/Complaint'
import { DueDate } from '@/components/DueDate'
import { Letter } from '@/components/Letter'
import { RefusalList } from '@/components/RefusalList'
import { VisitResult } from '@/components/VisitResult'
import { newCase, toggleTask } from '@/lib/case'
import { checkEligibility, getErrand } from '@/lib/eligibility'
import { getCard } from '@/lib/rules'
import { loadCases, saveCase } from '@/lib/store'
import type { Case, ErrandId } from '@/lib/types'

export default function CasePage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [c, setCase] = useState<Case | null | undefined>(undefined)
  const [answering, setAnswering] = useState(false)
  const [refused, setRefused] = useState(false)
  const [open, setOpen] = useState<'letter' | 'visit' | null>(null)

  useEffect(() => {
    const found = loadCases().find(x => x.id === id) ?? null
    setCase(found)
    setAnswering(found?.bankType === 'unknown')
    setRefused(false)
  }, [id])

  if (c === undefined) return null
  if (c === null) {
    return (
      <div className="stack">
        <h1>Ye kaam is phone mein nahi mila</h1>
        <Link href="/">Naya kaam shuru kijiye</Link>
      </div>
    )
  }

  function update(next: Case) {
    saveCase(next)
    setCase(next)
  }
  function switchTo(errand: ErrandId) {
    const next = newCase(errand, new Date())
    saveCase(next)
    router.push(`/case/${next.id}`)
  }

  const errand = getErrand(c.errand)
  const verdict = checkEligibility(c.errand, c.bankType, c.answers)
  const card = c.current && getCard(c.current.cardId)

  return (
    <div className="stack">
      <Link href="/">Sabhi kaam</Link>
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
          <Papers case={c} update={update} />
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
          onConfirm={(cardId, heard) => update({ ...c, current: { cardId, heard } })}
          onSwitch={switchTo}
          onBack={() => setRefused(false)}
        />
      ) : (
        <section className="stack">
          <DueDate case={c} onSave={update} />
          <Complaint case={c} onSave={update} />
          <Papers case={c} update={update} />
          <button className="choice" onClick={() => setOpen('letter')}>Letter banaiye</button>
          <button className="choice" onClick={() => setOpen('visit')}>Branch mein kya hua?</button>
          <button className="primary" onClick={() => setRefused(true)}>Clerk ne mana kiya</button>
          <button className="quiet" onClick={() => setAnswering(true)}>Jawab badliye</button>
        </section>
      )}
    </div>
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
