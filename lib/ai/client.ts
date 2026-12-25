const BASE_URL = 'https://api.sarvam.ai'

/** The service can't be used right now, for whatever reason. Callers fall back; users never see why. */
export class AiUnavailable extends Error {
  constructor(readonly reason: string) {
    super(reason)
  }
}

/** Records why a call failed, for the server's log. Only the reason: never the user's words, the answer or the key. */
export function failed(path: string, reason: string): AiUnavailable {
  console.error(`Sarvam ${path} failed: ${reason}`)
  return new AiUnavailable(reason)
}

/** Names a network error by its code, such as ECONNRESET. Its message stays out, as it could hold part of the request. */
function describe(error: unknown): string {
  if (!(error instanceof Error)) return 'request failed'
  if (error.name === 'TimeoutError') return 'timed out'
  const code = (error.cause as { code?: unknown } | undefined)?.code
  return `request failed (${typeof code === 'string' ? code : error.name})`
}

/** One try, no retries: someone is waiting at a bank counter, and every screen has a fallback. */
export async function post(path: string, body: object | FormData, timeoutMs = 6000): Promise<unknown> {
  const key = process.env.SARVAM_API_KEY
  if (!key) throw failed(path, 'no API key is set')

  const isForm = body instanceof FormData
  try {
    const response = await fetch(BASE_URL + path, {
      method: 'POST',
      headers: { 'api-subscription-key': key, ...(!isForm && { 'content-type': 'application/json' }) },
      body: isForm ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!response.ok) throw failed(path, `status ${response.status}`)
    return await response.json()
  } catch (cause) {
    if (cause instanceof AiUnavailable) throw cause
    throw failed(path, describe(cause))
  }
}
