'use client'
import { useState, type FormEvent } from 'react'
import { HoldToSpeak } from '@/components/HoldToSpeak'
import { getErrand } from '@/lib/eligibility'
import { NOT_SURE } from '@/lib/format'
import type { MatchResult } from '@/lib/match-result'
import { requestMatch } from '@/lib/request-match'
import type { Card, ErrandId } from '@/lib/types'
import { useHeadingFocus } from '@/lib/use-heading-focus'

/** The list's words, which differ when the user plays the clerk. */
export type RefusalCopy = Record<'title' | 'hint' | 'hold' | 'holdNote' | 'write' | 'back', string>

const FOR_CUSTOMER: RefusalCopy = {
  title: 'Clerk ne kya kaha?',
  hint: 'Counter se thoda hat kar, aaram se chuniye.',
  hold: 'Dabaye rakhiye: clerk ne kya kaha?',
  holdNote: 'Clerk ko record mat kijiye, unki baat khud dohraiye.',
  write: 'List mein nahi hai? Clerk ki baat likhiye',
  back: 'Kaagaz ki list par wapas',
}

type Props = {
  errand: ErrandId
  /** The cards that may be shown. A match to any other card counts as not sure. */
  cards: Card[]
  onConfirm: (cardId: string, heard: string) => void
  onSwitch: (to: ErrandId) => void
  onBack: () => void
  copy?: RefusalCopy
}
type View =
  | { at: 'list'; status?: 'searching' | 'failed' }
  | { at: 'confirm'; cardId: string }
  | { at: 'choose'; cardIds: string[] }
  | { at: 'switch'; to: ErrandId }
  | { at: 'not-sure' }

function viewFor(result: MatchResult, cards: Card[]): View {
  const shown = (id: string) => cards.some(c => c.id === id)
  switch (result.kind) {
    case 'one': return shown(result.cardId) ? { at: 'confirm', cardId: result.cardId } : { at: 'not-sure' }
    case 'two': {
      const cardIds = result.cardIds.filter(shown)
      return cardIds.length > 0 ? { at: 'choose', cardIds } : { at: 'not-sure' }
    }
    case 'switch': return { at: 'switch', to: result.to }
    case 'not-sure': return { at: 'not-sure' }
    case 'unavailable': return { at: 'list', status: 'failed' }
  }
}

/** Finds which refusal the clerk gave, from a tap or from the user's own words. A rule only shows after a yes. */
export function RefusalList({ errand, cards, onConfirm, onSwitch, onBack, copy = FOR_CUSTOMER }: Props) {
  const [view, setView] = useState<View>({ at: 'list' })
  const [heard, setHeard] = useState('')
  const screen = useHeadingFocus<HTMLElement>(view.at)

  async function findCard(words: string) {
    const searching: View = { at: 'list', status: 'searching' }
    setHeard(words)
    setView(searching)
    const found = viewFor(await requestMatch(words, errand), cards)
    // A tap made while searching wins over the late answer.
    setView(now => (now === searching ? found : now))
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
  function tap(cardId: string) {
    setHeard('')
    setView({ at: 'confirm', cardId })
  }

  if (view.at === 'not-sure') {
    return (
      <section className="stack" ref={screen}>
        {heard && <p className="stamp">{heard}</p>}
        <p className="say">{NOT_SURE}</p>
        <button className="quiet" onClick={backToList}>List phir se dekhiye</button>
      </section>
    )
  }
  if (view.at === 'switch') {
    return (
      <section className="stack" ref={screen}>
        <p className="stamp">{heard}</p>
        <h2>Kya ye baat doosre kaam ki hai?</h2>
        <p>{getErrand(view.to).title}</p>
        <button className="primary" onClick={() => onSwitch(view.to)}>Haan, wo kaam kholiye</button>
        <button className="choice" onClick={() => setView({ at: 'not-sure' })}>Nahi, isi kaam ki hai</button>
      </section>
    )
  }
  if (view.at === 'confirm') {
    const card = cards.find(c => c.id === view.cardId)!
    return (
      <section className="stack" ref={screen}>
        <h2>Clerk ne yahi kaha?</h2>
        {heard && <p className="soft">Aapne bataya: <span>{heard}</span></p>}
        <p className="stamp">{card.clerkLine}</p>
        <button className="primary" onClick={() => onConfirm(card.id, heard || card.clerkLine)}>Haan, yahi kaha</button>
        <button className="choice" onClick={backToList}>Nahi, kuch aur kaha</button>
      </section>
    )
  }
  if (view.at === 'choose') {
    // Choosing answers "what did the clerk say?", so it needs no second yes.
    return (
      <section className="stack" ref={screen}>
        <h2>Inmein se kya kaha?</h2>
        <p className="soft">Aapne bataya: <span>{heard}</span></p>
        {view.cardIds.length > 1 && <p className="soft">Dono kaha ho to pehle ek chuniye, doosra uske baad.</p>}
        <CardButtons cards={cards.filter(c => view.cardIds.includes(c.id))} onPick={id => onConfirm(id, heard)} />
        <button className="choice" onClick={() => setView({ at: 'not-sure' })}>Inmein se kuch nahi</button>
      </section>
    )
  }
  return (
    <section className="stack" ref={screen}>
      <div className="tight">
        <h2>{copy.title}</h2>
        <p className="soft">{copy.hint}</p>
      </div>
      <HoldToSpeak onText={words => void findCard(words)} label={copy.hold} note={copy.holdNote} />
      {view.status === 'searching' && <p role="status">Niyam dhoondh rahe hain...</p>}
      {view.status === 'failed' && <p className="warn" role="status">Abhi khoj nahi paye. Neeche list se chuniye.</p>}
      <div className="tight"><CardButtons cards={cards} onPick={tap} /></div>
      <form className="tight" onSubmit={submit}>
        <label htmlFor="words">{copy.write}</label>
        <input id="words" name="words" className="field" maxLength={500} autoComplete="off" defaultValue={heard} />
        <p className="soft">Ye baat niyam dhoondhne ke liye bheji jaati hai. Account number mat likhiye.</p>
        <button className="choice">Dhoondhiye</button>
      </form>
      <button className="quiet" onClick={() => setView({ at: 'not-sure' })}>Inmein se kuch nahi</button>
      <button className="quiet" onClick={onBack}>{copy.back}</button>
    </section>
  )
}

function CardButtons({ cards, onPick }: { cards: Card[]; onPick: (id: string) => void }) {
  return cards.map(card => (
    <button key={card.id} className="stamp" onClick={() => onPick(card.id)}>{card.clerkLine}</button>
  ))
}
