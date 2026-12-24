import type { LetterFields } from '@/lib/letter'
import type { Case } from '@/lib/types'
import css from './fields.module.css'

type Props = { case: Case; fields: LetterFields; onChange: (fields: LetterFields) => void }

export const emptyFields: LetterFields = { name: '', branch: '', accountEnding: '' }

/** Blank fields are fine: they print as lines to fill by hand. */
export function LetterFieldsForm({ case: c, fields, onChange }: Props) {
  const set = (change: Partial<LetterFields>) => onChange({ ...fields, ...change })
  const isClaim = c.errand === 'late-parent'
  return (
    <div className="tight">
      <label className={css.field}>
        {c.speaker === 'relative' ? 'Nominee ka naam' : 'Aapka naam'}
        <input value={fields.name} autoComplete="name" onChange={e => set({ name: e.target.value })} />
      </label>
      <label className={css.field}>
        Bank ka naam
        <input value={fields.bank ?? c.bank} onChange={e => set({ bank: e.target.value })} />
      </label>
      <label className={css.field}>
        Branch
        <input value={fields.branch} onChange={e => set({ branch: e.target.value })} />
      </label>
      <label className={css.field}>
        Account ke aakhri 4 ank
        <input
          value={fields.accountEnding} inputMode="numeric" maxLength={4} autoComplete="off"
          onChange={e => set({ accountEnding: e.target.value.replace(/[^0-9]/g, '').slice(0, 4) })}
        />
        <small>Poora account number yahan mat likhiye.</small>
      </label>
      {(isClaim || c.errand === 'parent-cant-come') && (
        <label className={css.field}>
          {isClaim ? 'Guzre hue account holder ka naam' : 'Account holder ka naam'}
          <input value={fields.holderName ?? ''} autoComplete="off" onChange={e => set({ holderName: e.target.value })} />
        </label>
      )}
      {isClaim && (
        <label className={css.field}>
          Kis tareekh ko guzre
          <input type="date" value={fields.diedOn ?? ''} onChange={e => set({ diedOn: e.target.value })} />
        </label>
      )}
      <p className="soft">Khaali chhodenge to letter mein haath se bharne ki jagah rahegi. Ye jaankari kahin save nahi hoti.</p>
    </div>
  )
}
