'use client'
import { useState, type FormEvent } from 'react'
import { HoldToSpeak } from '@/components/HoldToSpeak'
import { getErrand } from '@/lib/eligibility'
import { NOT_SURE, release } from '@/lib/format'
import type { MatchResult } from '@/lib/match-result'
import { requestMatch } from '@/lib/request-match'
import { getCard, getCards } from '@/lib/rules'
import type { ErrandId } from '@/lib/types'

type Props = {
  errand: ErrandId
  onConfirm: (cardId: string, heard: string) => void
  onSwitch: (to: ErrandId) => void
  onBack: () => void
}
type View =
  | { at: 'list'; failed?: boolean }
  | { at: 'searching' }
  | { at: 'confirm'; cardId: string }
  | { at: 'choose'; cardIds: string[] }
  | { at: 'switch'; to: ErrandId }
  | { at: 'not-sure' }

function viewFor(result: MatchResult): View {
  switch (result.kind) {
    case 'one': return { at: 'confirm', cardId: result.cardId }
    case 'two': return { at: 'choose', cardIds: result.cardIds }
    case 'switch': return { at: 'switch', to: result.to }
    case 'not-sure': return { at: 'not-sure' }
    case 'unavailable': return { at: 'list', failed: true }
  }
}

/** Finds which refusal the clerk gave, from a tap or from the user's own words. A rule only shows after a yes. */
export function RefusalList({ errand, onConfirm, onSwitch, onBack }: Props) {
  const [view, setView] = useState<View>({ at: 'list' })
  const [heard, setHeard] = useState('')

  async function findCard(words: string) {
    setHeard(words)
    setView({ at: 'searching' })
    setView(viewFor(await requestMatch(words, errand)))
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const words = String(new FormData(event.currentTarget).get('words')).trim()
    if (words) void findCard(words)
  }
  function backToList() {
    setHeard('')
    setView({ at: 'list' })
  }
  const pick = (cardId: string) => setView({ at: 'confirm', cardId })

  if (view.at === 'searching') return <p role="status">Niyam dhoondh rahe hain</p>

  if (view.at === 'not-sure') {
    return (
      <section className="stack">
        {heard && <p className="stamp">{heard}</p>}
        <p className="say">{NOT_SURE}</p>
        <button className="quiet" onClick={backToList}>List phir se dekhiye</button>
      </section>
    )
  }
  if (view.at === 'switch') {
    return (
      <section className="stack">
        <p className="stamp">{heard}</p>
        <h2>Kya ye baat doosre kaam ki hai?</h2>
        <p>{getErrand(view.to).title}</p>
        <button className="primary" onClick={() => onSwitch(view.to)}>Haan, wo kaam kholiye</button>
        <button className="choice" onClick={() => setView({ at: 'not-sure' })}>Nahi, isi kaam ki hai</button>
      </section>
    )
  }
  if (view.at === 'confirm') {
    const card = getCard(view.cardId)!
    return (
      <section className="stack">
        <h2>Clerk ne yahi kaha?</h2>
        {heard && <p className="soft">Aapne bataya: <span>{heard}</span></p>}
        <p className="stamp">{card.clerkLine}</p>
        <button className="primary" onClick={() => onConfirm(card.id, heard || card.clerkLine)}>Haan, yahi kaha</button>
        <button className="choice" onClick={backToList}>Nahi, kuch aur kaha</button>
      </section>
    )
  }
  if (view.at === 'choose') {
    return (
      <section className="stack">
        <h2>Inmein se kya kaha?</h2>
        <p className="soft">Aapne bataya: <span>{heard}</span></p>
        <CardButtons ids={view.cardIds} onPick={pick} />
        <button className="choice" onClick={() => setView({ at: 'not-sure' })}>Inmein se kuch nahi</button>
      </section>
    )
  }
  return (
    <section className="stack">
      <div className="tight">
        <h2>Clerk ne kya kaha?</h2>
        <p className="soft">Counter se thoda hat kar, aaram se chuniye.</p>
      </div>
      <HoldToSpeak onText={words => void findCard(words)} />
      {view.failed && <p className="warn" role="status">Abhi khoj nahi paye. Neeche list se chuniye.</p>}
      <CardButtons ids={getCards(errand, { release }).map(c => c.id)} onPick={pick} />
      <form className="tight" onSubmit={submit}>
        <label htmlFor="words">List mein nahi hai? Clerk ki baat likhiye</label>
        <input id="words" name="words" className="field" maxLength={500} autoComplete="off" defaultValue={heard} />
        <button className="choice">Dhoondhiye</button>
      </form>
      <button className="quiet" onClick={() => setView({ at: 'not-sure' })}>Inmein se kuch nahi</button>
      <button className="quiet" onClick={onBack}>Kaagaz ki list par wapas</button>
    </section>
  )
}

function CardButtons({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) {
  return ids.map(id => (
    <button key={id} className="stamp" onClick={() => onPick(id)}>{getCard(id)!.clerkLine}</button>
  ))
}
