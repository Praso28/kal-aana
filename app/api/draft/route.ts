import { z } from 'zod'
import { extractVisit } from '@/lib/ai/extract-visit'
import { limited } from '@/lib/limit'

const Body = z.object({ text: z.string().trim().min(1).max(2000) })

export async function POST(request: Request): Promise<Response> {
  const body = Body.safeParse(await request.json().catch(() => null))
  if (!body.success) return Response.json({ error: 'Invalid request' }, { status: 400 })
  const overLimit = limited(request)
  if (overLimit) return overLimit
  return Response.json({ visit: await extractVisit(body.data.text) })
}
