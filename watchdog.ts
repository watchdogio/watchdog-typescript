const size = (value: string) => new TextEncoder().encode(value).length
const control = /[\u0000-\u001f\u007f-\u009f]/u

export function tracker(endpoint: string, site: string) {
  const url = new URL(endpoint)
  if (url.protocol !== 'https:' || url.username || url.password ||
      url.search || url.hash || !site.trim()) throw new Error('Invalid configuration')

  return async function send(name: string, path: string, props: Record<string, string> = {}) {
    if (!name.trim() || control.test(name) || size(name) > 80 ||
        !path.startsWith('/') || control.test(path) || /[?#]/.test(path) ||
        size(path) > 1024 || !props || typeof props !== 'object' ||
        Array.isArray(props) || Object.values(props).some(v => typeof v !== 'string') ||
        size(JSON.stringify(props)) > 2048) throw new Error('Invalid event')
    const body = JSON.stringify({ site, events: [{ name, path, props }] })
    if (size(body) > 32768) throw new Error('Batch too large')
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(10000),
      body
    })
    return response.status
  }
}
