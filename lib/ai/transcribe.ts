import { z } from 'zod'
import { failed, post } from './client'

export const MAX_BYTES = 2 * 1024 * 1024

/** What phones record: webm on Android, mp4 on iPhone. The live checks send mp3. */
const EXTENSIONS: Record<string, string> = { 'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/mpeg': 'mp3' }

const Reply = z.object({ transcript: z.string() })

/** "audio/webm;codecs=opus" becomes "audio/webm". */
const baseType = (audio: Blob) => audio.type.split(';')[0].trim().toLowerCase()

export const isSupported = (audio: Blob) => baseType(audio) in EXTENSIONS

/**
 * Turns a clip of up to 30 seconds into text. The clip is only passed along, never stored.
 * No keyterms are sent: in live checks they replaced other words, so "self-declaration" came back as "BSBD".
 */
export async function transcribe(audio: Blob): Promise<string> {
  const type = baseType(audio)
  const form = new FormData()
  form.set('file', new Blob([audio], { type }), `clip.${EXTENSIONS[type]}`)
  form.set('model', 'saaras:v4')
  form.set('mode', 'codemix')
  form.set('language_code', 'unknown')
  const reply = Reply.safeParse(await post('/speech-to-text', form))
  if (!reply.success) throw failed('/speech-to-text', 'unexpected answer')
  return reply.data.transcript.trim()
}
