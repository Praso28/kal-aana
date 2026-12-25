import { useLang } from '@/components/Language'
import type { LetterFields } from '@/lib/letter'
import type { Case } from '@/lib/types'
import css from './fields.module.css'

type Props = { case: Case; fields: LetterFields; onChange: (fields: LetterFields) => void }

export const emptyFields: LetterFields = { name: '', branch: '', accountEnding: '' }

/** Blank fields are fine: they print as lines to fill by hand. */
export function LetterFieldsForm({ case: c, fields, onChange }: Props) {
  const { t } = useLang()
  const set = (change: Partial<LetterFields>) => onChange({ ...fields, ...change })
  const isClaim = c.errand === 'late-parent'
  return (
    <div className="tight">
      <label className={css.field}>
        {t(c.speaker === 'relative' ? 'Nominee ka naam' : 'Aapka naam')}
        <input value={fields.name} autoComplete="name" onChange={e => set({ name: e.target.value })} />
      </label>
      <label className={css.field}>
        {t('Bank ka naam')}
        <input value={fields.bank ?? c.bank} onChange={e => set({ bank: e.target.value })} />
      </label>
      <label className={css.field}>
        {t('Branch')}
        <input value={fields.branch} onChange={e => set({ branch: e.target.value })} />
      </label>
      <label className={css.field}>
        {t('Account ke aakhri 4 ank')}
        <input
          value={fields.accountEnding} inputMode="numeric" maxLength={4} autoComplete="off"
          onChange={e => set({ accountEnding: e.target.value.replace(/[^0-9]/g, '').slice(0, 4) })}
        />
        <small>{t('Poora account number yahan mat likhiye.')}</small>
      </label>
      {(isClaim || c.errand === 'parent-cant-come') && (
        <label className={css.field}>
          {t(isClaim ? 'Guzre hue account holder ka naam' : 'Account holder ka naam')}
          <input value={fields.holderName ?? ''} autoComplete="off" onChange={e => set({ holderName: e.target.value })} />
        </label>
      )}
      {isClaim && (
        <label className={css.field}>
          {t('Kis date ko guzre')}
          <input type="date" value={fields.diedOn ?? ''} onChange={e => set({ diedOn: e.target.value })} />
        </label>
      )}
      <p className="soft">{t('Khaali chhodenge to letter mein haath se bharne ki jagah rahegi. Ye details kahin save nahi hoti.')}</p>
    </div>
  )
}
