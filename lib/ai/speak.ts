import { z } from 'zod'
import { languageOf, type Lang } from '../langs'
import { failed, post } from './client'

const Reply = z.object({ audios: z.array(z.string().min(1)).min(1) })

/** A customer-service or conversation voice made for each language, where there is one. */
const SPEAKERS: Record<Lang, string> = {
  hi: 'aparna_hi_customer',
  hinglish: 'aparna_hi_customer',
  mr: 'ishita_mr_conversational',
}

/** Speaks one sentence and returns the mp3. Used only when making the saved files. */
export async function speak(text: string, lang: Lang = 'hi'): Promise<Buffer> {
  const reply = Reply.safeParse(await post('/text-to-speech', {
    text,
    language_code: languageOf(lang).speech,
    model: 'bulbul:v4-flash',
    speaker: SPEAKERS[lang],
    pace: 0.9,
    output_audio_codec: 'mp3',
  }, 30_000))
  if (!reply.success) throw failed('/text-to-speech', 'no audio in the answer')
  return Buffer.from(reply.data.audios[0], 'base64')
}
