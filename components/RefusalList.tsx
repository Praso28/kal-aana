'use client'
import { useState } from 'react'
import { NOT_SURE, release } from '@/lib/format'
import { getCard, getCards } from '@/lib/rules'
import type { ErrandId } from '@/lib/types'

type Props = { errand: ErrandId; onConfirm: (cardId: string, heard: string) => void; onBack: () => void }

export function RefusalList({ errand, onConfirm, onBack }: Props) {
  const [picked, setPicked] = useState<string | null>(null)
  const [notSure, setNotSure] = useState(false)

  if (notSure) {
    return (
      <section className="stack">
        <p className="say">{NOT_SURE}</p>
        <button className="quiet" onClick={() => setNotSure(false)}>List phir se dekhiye</button>
      </section>
    )
  }
  if (picked) {
    const card = getCard(picked)!
    return (
      <section className="stack">
        <h2>Clerk ne yahi kaha?</h2>
        <p className="stamp">{card.clerkLine}</p>
        <button className="primary" onClick={() => onConfirm(card.id, card.clerkLine)}>Haan, yahi kaha</button>
        <button className="choice" onClick={() => setPicked(null)}>Nahi, kuch aur kaha</button>
      </section>
    )
  }
  return (
    <section className="stack">
      <div className="tight">
        <h2>Clerk ne kya kaha?</h2>
        <p className="soft">Counter se thoda hat kar, aaram se chuniye.</p>
      </div>
      {getCards(errand, { release }).map(card => (
        <button key={card.id} className="stamp" onClick={() => setPicked(card.id)}>{card.clerkLine}</button>
      ))}
      <button className="choice" onClick={() => setNotSure(true)}>Inmein se kuch nahi</button>
      <button className="quiet" onClick={onBack}>Kaagaz ki list par wapas</button>
    </section>
  )
}
