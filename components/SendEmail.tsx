'use client'
import { useState } from 'react'
import { useLang } from '@/components/Language'
import { mailLink } from '@/lib/email'
import type { Key } from '@/lib/i18n'
import css from './fields.module.css'

type Props = { suggested: string | null; hint: Key; page?: string; draft: string }

/** Hands the draft to the user's own email app. The address stays editable, and the app itself sends nothing. */
export function SendEmail({ suggested, hint, page, draft }: Props) {
  const { t } = useLang()
  const [to, setTo] = useState(suggested ?? '')
  const link = mailLink(to, draft)
  return (
    <div className="tight">
      <label className={css.field}>
        {t('Kis email par bhejna hai')}
        <input type="email" value={to} autoComplete="off" onChange={e => setTo(e.target.value)} />
        <small>{t(hint)}</small>
      </label>
      {page && <a href={page} target="_blank" rel="noreferrer">{t('Bank ka complaint page')}</a>}
      {link && <a className="primary" href={link}>{t('Email app mein kholiye')}</a>}
    </div>
  )
}
