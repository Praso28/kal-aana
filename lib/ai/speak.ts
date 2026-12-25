import { z } from 'zod'
import { failed, post } from './client'

const Reply = z.object({ audios: z.array(z.string().min(1)).min(1) })

/** Speaks one Hindi sentence and returns the mp3. Used only when making the saved files. */
export async function speak(text: string): Promise<Buffer> {
  const reply = Reply.safeParse(await post('/text-to-speech', {
    text,
    language_code: 'hi-IN',
    model: 'bulbul:v4-flash',
    speaker: 'aparna_hi_customer',
    pace: 0.9,
    output_audio_codec: 'mp3',
  }, 30_000))
  if (!reply.success) throw failed('/text-to-speech', 'no audio in the answer')
  return Buffer.from(reply.data.audios[0], 'base64')
}
