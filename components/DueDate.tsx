'use client'
import { complaintDates } from '@/lib/dates'
import { getErrand } from '@/lib/eligibility'
import { longDate } from '@/lib/format'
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
export function DueDate({ case: c, onSave }: { case: Case; onSave?: (c: Case) => void }) {
  if (c.status === 'done' || (!c.due && !c.complaintSentOn)) return null
  const { title } = getErrand(c.errand)
  const ombudsman = c.complaintSentOn ? complaintDates(c.complaintSentOn) : null
  const reminder = ombudsman?.ombudsmanFrom ?? c.due!.date

  return (
    <section className="stack">
      {ombudsman ? (
        <div className="sheet">
          <h2>Bank ko 30 din dijiye</h2>
          <p>
            Tab bhi jawab na aaye, to <strong>{longDate(ombudsman.ombudsmanFrom)}</strong> se RBI Ombudsman ko muft
            shikayat kar sakte hain. Aakhri tareekh <strong>{longDate(ombudsman.ombudsmanUntil)}</strong> hai.
          </p>
          <p className="soft">
            Din us tareekh se gine jaate hain jab bank ko shikayat mili. Bank ka jawab aaye par theek na lage, to pehle
            bhi ja sakte hain, aur aakhri tareekh us jawab se 90 din baad hogi.
          </p>
          <a href={OMBUDSMAN_URL} target="_blank" rel="noreferrer">RBI ki shikayat website</a>
        </div>
      ) : (
        <div className="sheet">
          <h2>{longDate(c.due!.date)}</h2>
          <p>Is din tak kaam na ho, to bank se dobara poochhiye.</p>
          <p className="soft">{c.due!.label}</p>
        </div>
      )}
      <button className="choice" onClick={() => download(`Bank follow-up: ${title}`, reminder)}>
        Calendar mein yaad dilaiye
      </button>
      {onSave && (
        <button className="quiet" onClick={() => onSave({ ...c, status: 'done', due: null })}>Kaam poora ho gaya</button>
      )}
    </section>
  )
}
