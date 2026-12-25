'use client'
import { useEffect, useId, useState } from 'react'
import { useLang } from '@/components/Language'
import { banks, findBranches, loadBranches, states, type Branch, type State } from '@/lib/branch'
import css from './fields.module.css'

const SHOWN = 6

type Props = { bank: string; onPick: (bank: string, branch: Branch) => void }

/** Finds a branch in the public list. The bank and state come first, so the phone loads only those branches. */
export function BranchPicker({ bank: bankName, onPick }: Props) {
  const { t } = useLang()
  const id = useId()
  const [open, setOpen] = useState(false)
  /** The button takes the focus back when the list closes, so a keyboard or screen reader keeps its place. */
  const [closed, setClosed] = useState(false)
  const [bank, setBank] = useState('')
  const [state, setState] = useState('')
  const [typed, setTyped] = useState('')
  const [loaded, setLoaded] = useState<{ key: string; branches: Branch[] | null } | null>(null)
  const inStates = banks.find(b => b.code === bank)?.states ?? []
  const key = inStates.includes(state) ? `${bank}-${state}` : ''

  useEffect(() => {
    if (!key) return
    let current = true
    loadBranches(bank, state).catch(() => null).then(branches => { if (current) setLoaded({ key, branches }) })
    return () => { current = false }
  }, [key, bank, state])

  function show() {
    setBank(banks.find(b => b.name === bankName)?.code ?? bank)
    setOpen(true)
  }
  if (!open) return <button type="button" className="choice" autoFocus={closed} onClick={show}>{t('Branch list se chuniye')}</button>

  const list = loaded?.key === key ? loaded.branches : undefined
  const found = list ? findBranches(list, typed) : []
  const message = !key ? ''
    : list === undefined ? t('Branch list aa rahi hai.')
    : list === null ? t('Branch list nahi khuli. Neeche khud likhiye.')
    : typed.trim().length < 2 ? ''
    : found.length === 0 ? t('Koi branch nahi mili. Spelling badliye, ya neeche khud likhiye.')
    : found.length > SHOWN ? t('{count} branch mili. Thoda aur likhiye.', { count: String(found.length) }) : ''

  function close() {
    setClosed(true)
    setOpen(false)
  }
  function pick(branch: Branch) {
    onPick(banks.find(b => b.code === bank)!.name, branch)
    close()
    setTyped('')
  }
  return (
    <div className="sheet">
      <div className={css.field}>
        <label htmlFor={`${id}-bank`}>{t('Bank')}</label>
        <select id={`${id}-bank`} lang="en" value={bank} onChange={e => setBank(e.target.value)}>
          <option value="">—</option>
          {banks.map(b => <option key={b.code} value={b.code}>{b.name}</option>)}
        </select>
      </div>
      <div className={css.field}>
        <label htmlFor={`${id}-state`}>{t('State')}</label>
        <select id={`${id}-state`} lang="en" value={key && state} disabled={!bank} onChange={e => setState(e.target.value)}>
          <option value="">—</option>
          {inStates.map(code => <option key={code} value={code}>{states[code as State]}</option>)}
        </select>
      </div>
      {list && (
        <label className={css.field}>
          {t('Branch, jagah, PIN ya IFSC')}
          <input value={typed} autoComplete="off" aria-describedby={`${id}-status`} onChange={e => setTyped(e.target.value)} />
          <small>{t('IFSC passbook ya cheque par likha hota hai. English mein likhiye.')}</small>
        </label>
      )}
      <p id={`${id}-status`} role="status" className="soft">{message}</p>
      {found.length > 0 && (
        <ul className="tight" lang="en">
          {found.slice(0, SHOWN).map(branch => (
            <li key={branch.ifsc}>
              <button type="button" className={css.branch} onClick={() => pick(branch)}>
                <strong>{branch.name}</strong>
                <small>{branch.address}</small>
                <small>{branch.ifsc}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="quiet" onClick={close}>{t('List band kijiye')}</button>
    </div>
  )
}
