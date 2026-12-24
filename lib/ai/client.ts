const BASE_URL = 'https://api.sarvam.ai'

/** The service can't be used right now, for whatever reason. Callers fall back; users never see why. */
export class AiUnavailable extends Error {}

/** One try, no retries: someone is waiting at a bank counter, and every screen has a fallback. */
export async function post(path: string, body: object | FormData, timeoutMs = 6000): Promise<unknown> {
  const key = process.env.SARVAM_API_KEY
  if (!key) throw new AiUnavailable('No API key is set')

  const isForm = body instanceof FormData
  try {
    const response = await fetch(BASE_URL + path, {
      method: 'POST',
      headers: { 'api-subscription-key': key, ...(!isForm && { 'content-type': 'application/json' }) },
      body: isForm ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!response.ok) throw new AiUnavailable(`Status ${response.status}`)
    return await response.json()
  } catch (cause) {
    if (cause instanceof AiUnavailable) throw cause
    throw new AiUnavailable('Request failed', { cause })
  }
}
