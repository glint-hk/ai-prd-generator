const TIMEOUT_MS = 70_000 // a little longer than the server allows itself

/** Returns a PRD, or throws an Error whose message can be shown as it is. Aborting `signal` throws an AbortError. */
export async function requestPrd(body, signal) {
  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  const controller = new AbortController()
  const stop = () => controller.abort()
  signal?.addEventListener('abort', stop)
  timeout.addEventListener('abort', stop)
  try {
    const res = await fetch('/api/generate-prd', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    // A gateway error page is HTML, not JSON
    const data = await res.json().catch(() => null)
    if (res.ok && data?.productName) return data
    throw new Error(data?.error || 'The service is not responding properly. Please try again in a minute.')
  } catch (err) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
    if (timeout.aborted) throw new Error('This took too long. Please try again.')
    if (err instanceof TypeError) throw new Error('Could not connect. Check your internet connection and try again.')
    throw err
  } finally {
    signal?.removeEventListener('abort', stop)
  }
}
