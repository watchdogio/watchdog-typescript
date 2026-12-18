# Watchdog for TypeScript

[![GitHub v0.1.1](https://img.shields.io/badge/GitHub-v0.1.1-24292f)](https://github.com/watchdogio/watchdog-typescript/releases/tag/v0.1.1) [![npm pending](https://img.shields.io/badge/npm-pending-966100)](#install) [![JSR v0.1.1](https://img.shields.io/badge/JSR-v0.1.1-007a5a)](https://jsr.io/@watchdogio/typescript)

A typed Fetch client with exported `Tracker`, `Event` and `Options` types. Choose either this package or the [sibling client](https://github.com/watchdogio/watchdog-javascript). They send the same events.

## Install

Install from [JSR](https://jsr.io/@watchdogio/typescript) in a Deno project.

```sh
deno add jsr:@watchdogio/typescript@0.1.1
```

For Node.js 20+ or browser bundlers, install the release tarball while npm publication is pending.

```sh
npm install https://github.com/watchdogio/watchdog-typescript/releases/download/v0.1.1/watchdogio-typescript-0.1.1.tgz
```

Deno needs network permission for the endpoint, for example `deno run --allow-net=example.org app.ts`.

## Record a view and an action

Use your public site ID and your own [first-party HTTPS endpoint](https://watchdog.io/docs/first-party#wire-contract-for-any-server). Keep the proxy key on the server. Run these calls only after consent.

```typescript
import { tracker } from "@watchdogio/typescript"

const send = tracker("https://example.org/insights", "wd_YOUR_SITE_ID")
const viewStatus = await send.pageview("/catalog")
const actionStatus = await send("SortChanged", "/catalog", { sort: "price" })
```

Use string property values. Each call resolves to a status number. Invalid input, blocked redirects, network errors and timeouts reject the promise. Configure the timeout or inject a Fetch-compatible function with the third argument, for example `{ timeoutMs: 3000 }`. Credentials and referrers are omitted.

### Send related actions together

```typescript
const status = await send.batch([
  { name: "SortChanged", path: "/catalog", props: { sort: "price" } },
  { name: "FiltersApplied", path: "/catalog" }
])
```

A batch accepts 1–10 events for the same visitor and site. They share one receipt time. The full batch is validated before any request.

### Browser frameworks

Use a same-origin endpoint. In React, Vue or Svelte, send actions from the interaction handler after the state change succeeds. Avoid firing during rendering. This example handles a failed request without blocking the UI.

```typescript
function onPriceSort() {
  void send("SortChanged", "/catalog", { sort: "price" })
    .catch(() => console.warn("Delivery unknown"))
}
```

For automatic pageviews, use the [browser embed](https://watchdog.io/docs/tracker) after consent and omit manual pageviews to avoid duplicates.

## What gets counted

Send one `pageview` per visible screen change. A custom action such as `SortChanged` counts separately and does not extend the five-minute online window. Use stable paths like `/catalog` without queries, fragments or customer IDs. Properties are stored in your archive. Leave personal information out.

Names must be nonblank and fit in 80 UTF-8 bytes. Paths start with `/` and fit in 1,024 bytes. Serialized properties have a 2,048-byte limit. The entire request must fit in 32,768 bytes.

| Result | How to handle it |
| --- | --- |
| 202 | Accepted. Check the screen or action in Real-time. |
| 204 | Dropped. Do not retry. |
| 400 or 413 | Check field names, types and UTF-8 sizes. |
| 403 or 404 | Check your site ID, proxy route, key and origin policy. |
| Other status or transport failure | Delivery is uncertain. Replaying the event can double count it. |

Requests describe the device making the call. Native apps usually omit `Origin`. For strict websites, use a separate app site with relaxed origins. Never fabricate an origin. For server-side forwarding, follow the [proxy rules](https://watchdog.io/docs/first-party) to preserve visitor attribution. See the [collection guide](https://watchdog.io/docs/native-apps) for the wire format.

## Development

Use Node.js 20+ and run `npm ci`, then `npm test`. The build generates ESM and TypeScript declarations in `dist/`. Inspect files with `npm pack --dry-run` and `deno publish --dry-run --config jsr.json`.

## License

[MIT](https://github.com/watchdogio/watchdog-typescript/blob/v0.1.1/LICENSE) · Copyright 2026 Watchdog.io
