# Watchdog for TypeScript

Send a screen view or a custom action to your [Watchdog](https://watchdog.io) site. Each call submits one event and returns the HTTP status. Run the example only after consent and replace the sample values with your public site ID and your own HTTPS endpoint.

## Set up

Copy `watchdog.ts` into your project. Use a modern browser with fetch and AbortSignal.timeout or Node.js 22.18+. For a browser, use a same-origin endpoint.

Configure [POST /insights](https://watchdog.io/docs/first-party#wire-contract-for-any-server) on your server. Keep the proxy key there. Use a fixed URL from trusted configuration. A native client typically sends no Origin header. For strict websites use a separate app site with relaxed origins. Never invent an Origin.

## Record an event

```typescript
import { tracker } from './watchdog.ts'

const send = tracker('https://example.org/insights', 'wd_YOUR_SITE_ID')
const status = await send('pageview', '/catalog')
const action = await send('SortChanged', '/catalog', { sort: 'price' })
```

For automatic browser tracking, use this [embed](https://watchdog.io/docs/tracker) after consent instead of sending manual pageviews. Your first-party route must serve the script on GET. Once loaded, call `window.watchdog.track("SortChanged", { sort: "price" })` for custom events. Its boolean result indicates local validation only.

```html
<script defer src="/insights" data-endpoint="/insights" data-site="wd_YOUR_SITE_ID"></script>
```

Use `pageview` once per visible screen change. An action like `SortChanged` counts separately and does not extend the five-minute online window. Use stable paths without queries, fragments, user IDs or search terms. Keep labels and properties free of personal data. Watchdog stores them in your archive.

## Check delivery

| Result | Meaning |
| --- | --- |
| 202 | Accepted. Look for the path or action in Real-time. |
| 204 | Discarded. Do not retry. |
| 400 or 413 | Check JSON, UTF-8 byte limits and field names. |
| 403 or 404 | Check site, route, server key and origin settings. |
| Other status or network failure | Delivery is unconfirmed. Avoid automatic retries to prevent duplicates. |

The [collection guide](https://watchdog.io/docs/native-apps) covers the wire format. These calls represent the device sending them. A backend sending requests on behalf of visitors must follow the [proxy rules](https://watchdog.io/docs/first-party) to preserve visitor attribution.

## Test locally

Run `node test.mjs` with Node.js 22.18+. Type-check with `tsc --strict --noEmit --target ES2022 watchdog.ts`.
