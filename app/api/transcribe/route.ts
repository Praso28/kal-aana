import { AiUnavailable } from '@/lib/ai/client'
import { isSupported, MAX_BYTES, transcribe } from '@/lib/ai/transcribe'
import { limited } from '@/lib/limit'

/** Room for the form's own headers around the clip. */
const FORM_OVERHEAD = 4096

const refuse = (error: string, status: number) => Response.json({ error }, { status })

export async function POST(request: Request): Promise<Response> {
  if (Number(request.headers.get('content-length')) > MAX_BYTES + FORM_OVERHEAD) return refuse('Too large', 413)

  const audio = (await request.formData().catch(() => null))?.get('audio')
  if (!(audio instanceof Blob) || audio.size === 0) return refuse('Invalid request', 400)
  if (audio.size > MAX_BYTES) return refuse('Too large', 413)
  if (!isSupported(audio)) return refuse('Unsupported audio', 415)

  const overLimit = limited(request)
  if (overLimit) return overLimit
  try {
    return Response.json({ text: await transcribe(audio) })
  } catch (error) {
    if (error instanceof AiUnavailable) return refuse('unavailable', 503)
    throw error
  }
}
