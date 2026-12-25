'use client'
import { useLang } from '@/components/Language'
import { complaintDates } from '@/lib/dates'
import { getErrand } from '@/lib/eligibility'
import { toIcs } from '@/lib/ics'
import type { Case } from '@/lib/types'

const OMBUDSMAN_URL = 'https://cms.rbi.org.in'

function download(title: string, date: string) {
  const url = URL.createObjectURL(new Blob([toIcs(title, date)], { type: 'text/calendar' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `kal-aana-${date}.ics`
  link.click()
  // Some phones read the file only after the click has returned.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** The next date to act on. Renders nothing when there is none. */
export function DueDate({ case: c }: { case: Case }) {
  const { t, own, date } = useLang()
  if (c.status === 'done' || (!c.due && !c.complaintSentOn)) return null
  const { title } = getErrand(c.errand)
  const ombudsman = c.complaintSentOn ? complaintDates(c.complaintSentOn) : null
  const reminder = ombudsman?.ombudsmanFrom ?? c.due!.date

  return (
    <section className="stack">
      {ombudsman ? (
        <div className="date">
          <h2>{t('Bank ko 30 din dijiye')}</h2>
          <p>
            {t('Tab bhi jawab na aaye, to {from} se RBI Ombudsman ko muft complaint kar sakte hain. Aakhri date {until} hai.', {
              from: date(ombudsman.ombudsmanFrom), until: date(ombudsman.ombudsmanUntil),
            })}
          </p>
          <p>{t('Din us date se gine jaate hain jab bank ko complaint mili. Bank ka jawab aaye par theek na lage, to pehle bhi ja sakte hain, aur aakhri date us jawab se 90 din baad hogi.')}</p>
          <a href={OMBUDSMAN_URL} target="_blank" rel="noreferrer">{t('RBI ki complaint website')}</a>
        </div>
      ) : (
        <div className="date">
          <p>{t('Agli date')}</p>
          <h2>{date(c.due!.date)}</h2>
          <p>{t('Is din tak kaam na ho, to bank se dobara poochhiye.')}</p>
          <p>{own(c.due!.label)}</p>
        </div>
      )}
      <button className="choice" onClick={() => download(t('Bank follow-up: {title}', { title: own(title) }), reminder)}>
        {t('Calendar mein yaad dilaiye')}
      </button>
    </section>
  )
}
