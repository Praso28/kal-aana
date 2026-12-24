import { PlayAnswer } from '@/components/PlayAnswer'
import { UNCHECKED, clauseLabel } from '@/lib/format'
import { sourceUrl } from '@/lib/rules'
import type { Card, Case } from '@/lib/types'

type Props = { card: Card; speaker: Case['speaker']; onBack: () => void }

export function Answer({ card, speaker, onBack }: Props) {
  const say = (speaker === 'relative' && card.say.relative) || card.say.self
  return (
    <section className="stack">
      <p className="stamp">{card.clerkLine}</p>
      <div className="tight">
        <p className="soft">Counter par jaakar ye kahiye</p>
        <p className="say">{say}</p>
        <PlayAnswer cardId={card.id} speaker={speaker} />
      </div>
      <div className="sheet">
        <strong>{clauseLabel(card)}</strong>
        <blockquote lang="en">{card.quote}</blockquote>
        {card.note && <p className="soft">{card.note}</p>}
        <a href={sourceUrl(card)} target="_blank" rel="noreferrer">RBI ki website par padhiye</a>
        {!card.checkedBy && <p className="warn">{UNCHECKED}</p>}
      </div>
      <button className="quiet" onClick={onBack}>Clerk ne kuch aur kaha</button>
    </section>
  )
}
