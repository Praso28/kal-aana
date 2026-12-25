'use client'
import { Icon } from '@/components/Icon'
import { useLang } from '@/components/Language'
import type { Key } from '@/lib/i18n'
import { STEPS, type Step } from '@/lib/steps'

const NAMES: Record<Step, Key> = { papers: 'Papers', bank: 'Bank', letter: 'Letter', date: 'Date' }

/** Where the errand has got to. Every step is a link, so nothing is locked behind the one before it. */
export function Steps({ current, links }: { current: Step; links: Partial<Record<Step, string>> }) {
  const { t } = useLang()
  const at = STEPS.indexOf(current)
  return (
    <nav className="steps" aria-label={t('Kaam ke step')}>
      <ol>
        {STEPS.map((step, i) => (
          <li key={step} data-at={i < at ? 'before' : i === at ? 'here' : 'ahead'}>
            <a href={links[step]} aria-current={i === at ? 'step' : undefined}>
              <span className="dot">{i < at ? <Icon name="tick" size="1rem" /> : i + 1}</span>
              {t(NAMES[step])}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
