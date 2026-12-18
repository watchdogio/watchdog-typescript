/** A single view or action. All events in one request share a receipt time. */
export interface Event {
  name: string
  path: string
  props?: Readonly<Record<string, string>>
}

/** Override fetch for a worker, test, or other Fetch-compatible runtime. */
export interface Options {
  fetch?: (endpoint: URL, init: RequestInit) => Promise<Response>
  timeoutMs?: number
}

/** Calling a tracker directly sends one event. Only HTTP 202 means accepted. */
export interface Tracker {
  (name: string, path: string, props?: Event["props"]): Promise<number>
  pageview(path: string, props?: Event["props"]): Promise<number>
  batch(events: readonly Event[]): Promise<number>
}

const encoder = new TextEncoder()
const size = (s: string) => encoder.encode(s).length
const control = /[\u0000-\u001f\u007f-\u009f]/u

function event({ name, path, props = {} }: Event): Event {
  if (typeof name !== "string" || !name.trim() || control.test(name) || size(name) > 80)
    throw new TypeError("Expected a nonblank name of at most 80 UTF-8 bytes")
  if (typeof path !== "string" || !path.startsWith("/") || control.test(path) ||
      /[?#]/.test(path) || size(path) > 1024)
    throw new TypeError("Expected a path without a query or fragment (max 1024 bytes)")
  if (!props || typeof props !== "object" ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(props)))
    throw new TypeError("Expected a plain object of string properties")
  const fields = Object.fromEntries(Object.entries(props))
  if (Object.values(fields).some(v => typeof v !== "string") ||
      size(JSON.stringify(fields)) > 2048)
    throw new TypeError("Expected string properties (max 2048 JSON bytes)")
  return { name, path, props: fields }
}

/** Configure an HTTPS first-party endpoint and a public Watchdog site ID.
 * Sends only when called. No credentials, referrer, redirects or automatic retries.
 */
export function tracker(endpoint: string, site: string, options: Options = {}): Tracker {
  const url = new URL(endpoint)
  if (url.protocol !== "https:" || url.username || url.password ||
      /[?#\\\s]/.test(endpoint) || control.test(endpoint) ||
      typeof site !== "string" || !site.trim() || control.test(site))
    throw new TypeError("Invalid endpoint or site ID")
  const { timeoutMs = 10000, fetch: transport } = options
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647)
    throw new RangeError("Expected a positive timeout in milliseconds")

  async function batch(events: readonly Event[]): Promise<number> {
    if (!Array.isArray(events) || events.length < 1 || events.length > 10)
      throw new RangeError("Send 1 to 10 events per request")
    const body = JSON.stringify({ site, events: Array.from(events, event) })
    if (size(body) > 32768) throw new RangeError("Batch exceeds 32768 bytes")
    const init: RequestInit = {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(timeoutMs),
      body
    }
    const response = await (transport ? transport(new URL(url.href), init) : fetch(url, init))
    return response.status
  }

  const send = (name: string, path: string, props?: Event["props"]) =>
    batch([props === undefined ? { name, path } : { name, path, props }])
  const pageview = (path: string, props?: Event["props"]) => send("pageview", path, props)
  return Object.assign(send, { batch, pageview })
}
