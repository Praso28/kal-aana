'use client'
import { useState, type FormEvent } from 'react'
import { HoldToSpeak } from '@/components/HoldToSpeak'
import { Icon } from '@/components/Icon'
import { useLang } from '@/components/Language'
import { getErrand } from '@/lib/eligibility'
import { NOT_SURE } from '@/lib/format'
import type { Key } from '@/lib/i18n'
import type { MatchResult } from '@/lib/match-result'
import { requestMatch } from '@/lib/request-match'
import type { Card, ErrandId } from '@/lib/types'
import { useHeadingFocus } from '@/lib/use-heading-focus'

/** The list's words, which differ when the user plays the clerk. */
export type RefusalCopy = Record<'title' | 'hint' | 'hold' | 'holdNote' | 'write' | 'back', Key>

const FOR_CUSTOMER: RefusalCopy = {
  title: 'Clerk ne kya kaha?',
  hint: 'Counter se thoda hat kar, aaram se chuniye.',
  hold: 'Kuch aur kaha? Dabaye rakhiye aur boliye',
  holdNote: 'Clerk ko record mat kijiye, unki baat khud dohraiye.',
  write: 'List mein nahi hai? Clerk ki baat likhiye',
  back: 'Mana nahi kiya? Aage badhiye',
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
  const { t, own } = useLang()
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
        {heard && <p className="heard-line">{heard}</p>}
        <p className="say">{t(NOT_SURE)}</p>
        <button className="quiet" onClick={backToList}>{t('List phir se dekhiye')}</button>
      </section>
    )
  }
  if (view.at === 'switch') {
    return (
      <section className="stack" ref={screen}>
        <p className="heard-line">{heard}</p>
        <h2>{t('Kya ye baat doosre kaam ki hai?')}</h2>
        <p>{own(getErrand(view.to).title)}</p>
        <button className="primary" onClick={() => onSwitch(view.to)}>{t('Haan, wo kaam kholiye')}</button>
        <button className="choice" onClick={() => setView({ at: 'not-sure' })}>{t('Nahi, isi kaam ki hai')}</button>
      </section>
    )
  }
  if (view.at === 'confirm') {
    const card = cards.find(c => c.id === view.cardId)!
    return (
      <section className="stack" ref={screen}>
        <h2>{t('Clerk ne yahi kaha?')}</h2>
        {heard && <p className="soft">{t('Aapne bataya:')} <span>{heard}</span></p>}
        <p className="heard-line">{own(card.clerkLine)}</p>
        <button className="primary" onClick={() => onConfirm(card.id, heard || own(card.clerkLine))}>{t('Haan, yahi kaha')}</button>
        <button className="choice" onClick={backToList}>{t('Nahi, kuch aur kaha')}</button>
      </section>
    )
  }
  if (view.at === 'choose') {
    // Choosing answers "what did the clerk say?", so it needs no second yes.
    return (
      <section className="stack" ref={screen}>
        <h2>{t('Inmein se kya kaha?')}</h2>
        <p className="soft">{t('Aapne bataya:')} <span>{heard}</span></p>
        {view.cardIds.length > 1 && <p className="soft">{t('Dono kaha ho to pehle ek chuniye, doosra uske baad.')}</p>}
        <CardButtons cards={cards.filter(c => view.cardIds.includes(c.id))} onPick={id => onConfirm(id, heard)} />
        <button className="choice" onClick={() => setView({ at: 'not-sure' })}>{t('Inmein se kuch nahi')}</button>
      </section>
    )
  }
  return (
    <section className="split" ref={screen}>
      <div className="stack">
        <div className="tight">
          <h2>{t(copy.title)}</h2>
          <p className="soft">{t(copy.hint)}</p>
        </div>
        {view.status === 'searching' && <p role="status">{t('Rule dhoondh rahe hain...')}</p>}
        {view.status === 'failed' && <p className="warn" role="status">{t('Abhi khoj nahi paye. Neeche list se chuniye.')}</p>}
        <div className="tight"><CardButtons cards={cards} onPick={tap} /></div>
      </div>
      <div className="stack own-words">
        <HoldToSpeak onText={words => void findCard(words)} label={copy.hold} note={copy.holdNote} />
        <details open={heard !== ''}>
          <summary id="write">{t(copy.write)}</summary>
          <form className="tight" onSubmit={submit}>
            <input name="words" aria-labelledby="write" className="field" maxLength={500} autoComplete="off" defaultValue={heard} />
            <p className="soft">{t('Ye baat rule dhoondhne ke liye bheji jaati hai. Account number mat likhiye.')}</p>
            <button className="choice">{t('Dhoondhiye')}</button>
          </form>
        </details>
        <button className="quiet" onClick={() => setView({ at: 'not-sure' })}>{t('Inmein se kuch nahi')}</button>
        <button className="quiet" onClick={onBack}>{t(copy.back)}</button>
      </div>
    </section>
  )
}

function CardButtons({ cards, onPick }: { cards: Card[]; onPick: (id: string) => void }) {
  const { own } = useLang()
  return cards.map(card => (
    <button key={card.id} className="refusal" onClick={() => onPick(card.id)}>
      {own(card.clerkLine)}<Icon name="go" size="1.25rem" />
    </button>
  ))
}
