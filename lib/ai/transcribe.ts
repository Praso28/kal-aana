import { z } from 'zod'
import { AiUnavailable, post } from './client'

export const MAX_BYTES = 2 * 1024 * 1024

/** What phones record: webm on Android, mp4 on iPhone. */
const EXTENSIONS: Record<string, string> = { 'audio/webm': 'webm', 'audio/mp4': 'mp4' }

/** Words the clerk is likely to use that are easy to mishear. */
const KEYTERMS = ['succession certificate', 'nominee', 'KYC', 'BSBD', 'surety', 'acknowledgement']

const Reply = z.object({ transcript: z.string() })

/** "audio/webm;codecs=opus" becomes "audio/webm". */
const baseType = (audio: Blob) => audio.type.split(';')[0].trim().toLowerCase()

export const isSupported = (audio: Blob) => baseType(audio) in EXTENSIONS

/** Turns a clip of up to 30 seconds into text. The clip is only passed along, never stored. */
export async function transcribe(audio: Blob): Promise<string> {
  const type = baseType(audio)
  const form = new FormData()
  form.set('file', new Blob([audio], { type }), `clip.${EXTENSIONS[type]}`)
  form.set('model', 'saaras:v4')
  form.set('mode', 'codemix')
  form.set('language_code', 'unknown')
  form.set('keyterms', JSON.stringify(KEYTERMS))
  const reply = Reply.safeParse(await post('/speech-to-text', form))
  if (!reply.success) throw new AiUnavailable('Unexpected answer')
  return reply.data.transcript.trim()
}
