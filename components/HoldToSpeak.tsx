'use client'
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { z } from 'zod'
import { Icon } from '@/components/Icon'
import { useLang } from '@/components/Language'
import type { Key } from '@/lib/i18n'
import { Recorder, type Recording } from '@/lib/recorder'

const MAX_TEXT = 500
const GIVE_UP_MS = 6000

const Reply = z.object({ text: z.string().trim().min(1) })

const HINTS: Record<'blocked' | 'too-short' | 'failed', Key> = {
  blocked: 'Mic nahi khula. Upar list se chuniye, ya neeche likh dijiye.',
  'too-short': 'Button dabaye rakhiye aur poori baat boliye, phir chhodiye.',
  failed: 'Awaaz samajh nahi aayi. Dobara boliye, ya upar list se chuniye.',
}
const LABELS: Record<'starting' | 'recording' | 'writing', Key> = {
  starting: 'Ek second...',
  recording: 'Sun raha hoon, bolkar chhod dijiye',
  writing: 'Likh raha hoon...',
}

async function askForText(audio: Blob): Promise<string> {
  const body = new FormData()
  body.set('audio', audio)
  const response = await fetch('/api/transcribe', { method: 'POST', body, signal: AbortSignal.timeout(GIVE_UP_MS) })
  if (!response.ok) throw new Error('Transcription failed')
  return Reply.parse(await response.json()).text.slice(0, MAX_TEXT)
}

const PRIVACY: Key = 'Awaaz likhne ke liye bheji jaati hai, hum use save nahi karte.'

type Props = {
  onText: (text: string) => void
  /** What the resting button says. */
  label: Key
  /** Comes before the privacy line. */
  note: Key
}

/** Hears the user repeat the clerk's words, lets them correct the text, then hands it over. */
export function HoldToSpeak({ onText, label, note }: Props) {
  const { t } = useLang()
  const [phase, setPhase] = useState<'idle' | keyof typeof LABELS>('idle')
  const [hint, setHint] = useState<keyof typeof HINTS | null>(null)
  const [draft, setDraft] = useState<string | null>(null)
  const recorder = useRef<Recorder | null>(null)

  useEffect(() => {
    let gone = false
    async function handle(result: Recording) {
      if (result.kind !== 'clip') {
        setPhase('idle')
        setHint(result.kind)
        return
      }
      setPhase('writing')
      try {
        const text = await askForText(result.audio)
        if (!gone) setDraft(text)
      } catch {
        if (!gone) setHint('failed')
      }
      if (!gone) setPhase('idle')
    }
    const current = new Recorder(handle)
    recorder.current = current
    return () => {
      gone = true
      current.cancel()
    }
  }, [])

  async function start() {
    if (phase !== 'idle') return
    setHint(null)
    setPhase('starting')
    await recorder.current?.start()
    setPhase(now => (now === 'starting' ? 'recording' : now))
  }
  const stop = () => recorder.current?.stop()

  function press(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    void start()
  }
  /** Keyboards and screen readers can't hold, so for them one press starts and the next one stops. */
  function toggle(event: MouseEvent) {
    if (event.detail !== 0) return
    if (phase === 'idle') void start()
    else stop()
  }

  if (draft !== null) {
    const text = draft.trim()
    return (
      <section className="tight">
        <label className="tight">
          <span>{t('Aapne kaha:')} <span className="soft">{t('(galat ho to yahin badal dijiye)')}</span></span>
          <textarea className="heard" rows={3} maxLength={MAX_TEXT} value={draft} onChange={e => setDraft(e.target.value)} />
        </label>
        <button className="primary" disabled={!text} onClick={() => onText(text)}>{t('Sahi hai, aage badhiye')}</button>
        <button className="quiet" onClick={() => setDraft(null)}>{t('Dobara boliye')}</button>
      </section>
    )
  }
  return (
    <section className="speak">
      <button
        className="hold"
        data-phase={phase}
        disabled={phase === 'writing'}
        onPointerDown={press}
        onPointerUp={stop}
        onPointerCancel={stop}
        onClick={toggle}
        onContextMenu={e => e.preventDefault()}
      >
        <span className="mic"><Icon name="mic" size="2.5rem" /></span>
        {t(phase === 'idle' ? label : LABELS[phase])}
      </button>
      <p role="status" className={hint ? 'warn' : 'soft'}>
        {hint ? t(HINTS[hint]) : `${t(note)} ${t(PRIVACY)}`}
      </p>
    </section>
  )
}
