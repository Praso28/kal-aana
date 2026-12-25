import { AiUnavailable, post } from '@/lib/ai/client'
import { limited } from '@/lib/limit'

export const dynamic = 'force-dynamic'

/** Open this before a demo. It makes one tiny real call, so it also catches a wrong key or used-up credits. */
export async function GET(request: Request): Promise<Response> {
  const overLimit = limited(request)
  if (overLimit) return overLimit
  try {
    await post('/v2/systemone', {
      model: 'sarvam-prism',
      state: 'hello',
      questions: { greeting: { type: 'choice', instructions: 'Is this a greeting?', criteria: { yes: 'A greeting.', no: 'Anything else.' } } },
    })
    return Response.json({ ok: true })
  } catch (error) {
    if (error instanceof AiUnavailable) return Response.json({ ok: false, reason: error.reason }, { status: 503 })
    throw error
  }
}
