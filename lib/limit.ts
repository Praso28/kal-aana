const MAX_CALLS = 20
const WINDOW_MS = 10 * 60_000

/** Times of each caller's recent allowed calls, oldest first. Held per server instance. */
const recent = new Map<string, number[]>()

/** True if this visitor may make another paid call now. Refused calls are not counted. */
export function allow(ip: string, now: number): boolean {
  for (const [visitor, times] of recent) {
    const live = times.filter(t => now - t < WINDOW_MS)
    if (live.length > 0) recent.set(visitor, live)
    else recent.delete(visitor)
  }
  const times = recent.get(ip) ?? []
  if (times.length >= MAX_CALLS) return false
  recent.set(ip, [...times, now])
  return true
}

/** For the top of a route: a 429 to return, or null to carry on. Each route counts separately. */
export function limited(request: Request, now = Date.now()): Response | null {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0].trim()
  const route = new URL(request.url).pathname
  if (allow(`${route} ${forwarded || 'unknown'}`, now)) return null
  console.warn(`Limit reached on ${route}`)
  return Response.json({ error: 'unavailable' }, { status: 429 })
}

export function resetLimits(): void {
  recent.clear()
}

export function trackedVisitors(): number {
  return recent.size
}
