import { BranchPicker } from '@/components/BranchPicker'
import { useLang } from '@/components/Language'
import type { LetterFields } from '@/lib/letter'
import type { Case } from '@/lib/types'
import css from './fields.module.css'

type Props = { case: Case; fields: LetterFields; onChange: (fields: LetterFields) => void }

/** Blank fields are fine: they print as lines to fill by hand. */
export function LetterFieldsForm({ case: c, fields, onChange }: Props) {
  const { t } = useLang()
  const set = (change: Partial<LetterFields>) => onChange({ ...fields, ...change })
  /** A listed branch's address belongs to that branch alone, so typing another name over it must not keep the old one. */
  const listed = Boolean(fields.ifsc)
  const isClaim = c.errand === 'late-parent'
  return (
    <div className="tight">
      <label className={css.field}>
        {t(c.speaker === 'relative' ? 'Nominee ka naam' : 'Aapka naam')}
        <input value={fields.name} autoComplete="name" onChange={e => set({ name: e.target.value })} />
      </label>
      <BranchPicker
        bank={fields.bank ?? c.bank}
        onPick={(bank, b) => set({ bank, branch: b.name, address: b.address, ifsc: b.ifsc })}
      />
      <label className={css.field}>
        {t('Bank ka naam')}
        <input value={fields.bank ?? c.bank} onChange={e => set({ bank: e.target.value, ...(listed && { branch: '', address: '', ifsc: '' }) })} />
      </label>
      <label className={css.field}>
        {t('Branch')}
        <input value={fields.branch} onChange={e => set({ branch: e.target.value, ...(listed && { address: '', ifsc: '' }) })} />
      </label>
      <label className={css.field}>
        {t('Branch ka address')}
        <textarea rows={2} value={fields.address ?? ''} onChange={e => set({ address: e.target.value })} />
        <small>{t('Zaroori nahi. List ka address purana ho sakta hai, isliye ek baar dekh lijiye.')}</small>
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
      <p className="soft">{t('Khaali chhodenge to letter mein haath se bharne ki jagah rahegi. Bank aur branch isi phone mein save hote hain, baaki details kahin nahi.')}</p>
    </div>
  )
}
