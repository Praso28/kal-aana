import type { ReactNode } from 'react'
import { useLang } from '@/components/Language'
import { PlayAnswer } from '@/components/PlayAnswer'
import { UNCHECKED, clauseLabel } from '@/lib/format'
import type { Key } from '@/lib/i18n'
import { sourceUrl } from '@/lib/rules'
import type { Card, Case } from '@/lib/types'

type Props = {
  card: Card
  speaker: Case['speaker']
  onBack: () => void
  /** Introduces the sentence to say. */
  lead?: Key
  /** The next steps. */
  children?: ReactNode
}

export function Answer({ card, speaker, onBack, lead = 'Counter par jaakar ye kahiye', children }: Props) {
  const { t, own } = useLang()
  const say = (speaker === 'relative' && card.say.relative) || card.say.self
  return (
    <section className="body answer">
      <div className="stack">
        <p className="heard-line"><small>{t('Clerk ne kaha')}</small>{own(card.clerkLine)}</p>
        <div className="speech">
          <p>{t(lead)}</p>
          <p className="say">{own(say)}</p>
          <PlayAnswer cardId={card.id} speaker={speaker} />
        </div>
      </div>
      <div className="rule">
        <strong>{clauseLabel(card)}</strong>
        <blockquote lang="en">{card.quote}</blockquote>
        {card.note && <p className="soft">{own(card.note)}</p>}
        <a href={sourceUrl(card)} target="_blank" rel="noreferrer">{t('RBI ki website par padhiye')}</a>
        {!card.checkedBy && <p className="warn">{t(UNCHECKED)}</p>}
      </div>
      <div className="actions">
        {children}
        <button className="quiet" onClick={onBack}>{t('Clerk ne kuch aur kaha')}</button>
      </div>
    </section>
  )
}
