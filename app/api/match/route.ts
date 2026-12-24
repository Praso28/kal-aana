import { z } from 'zod'
import { limited } from '@/lib/limit'
import { matchLine } from '@/lib/match'
import { ErrandId } from '@/lib/types'

const Body = z.object({ line: z.string().trim().min(1).max(500), errand: ErrandId })

export async function POST(request: Request): Promise<Response> {
  const body = Body.safeParse(await request.json().catch(() => null))
  if (!body.success) return Response.json({ error: 'Invalid request' }, { status: 400 })
  const overLimit = limited(request)
  if (overLimit) return overLimit
  return Response.json(await matchLine(body.data.line, body.data.errand))
}
