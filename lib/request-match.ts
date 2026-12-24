import { MatchResult } from './match-result'
import { redact } from './redact'
import type { ErrandId } from './types'

/** Asks the server to match the clerk's words. Any failure means "use the list". */
export async function requestMatch(line: string, errand: ErrandId): Promise<MatchResult> {
  try {
    const response = await fetch('/api/match', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ line: redact(line), errand }),
      signal: AbortSignal.timeout(6000),
    })
    return MatchResult.parse(await response.json())
  } catch {
    return { kind: 'unavailable' }
  }
}
