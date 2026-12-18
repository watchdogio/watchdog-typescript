import assert from 'node:assert/strict'
import { tracker } from './watchdog.ts'

const send = tracker('https://example.org/insights', 'wd_demo')
let calls = 0
globalThis.fetch = async (url, options) => {
  calls++
  assert.equal(url.href, 'https://example.org/insights')
  assert.equal(options.method, 'POST')
  assert.equal(options.redirect, 'error')
  assert.equal(options.credentials, 'omit')
  assert.deepEqual(options.headers, { 'Content-Type': 'text/plain;charset=UTF-8' })
  assert.deepEqual(JSON.parse(options.body), {
    site: 'wd_demo', events: [{ name: 'SortChanged', path: '/shop', props: { sort: 'price' } }]
  })
  return new Response(null, { status: 204 })
}
assert.equal(await send('SortChanged', '/shop', { sort: 'price' }), 204)
await assert.rejects(send('é'.repeat(41), '/'))
await assert.rejects(send('pageview', '/?email=x'))
await assert.rejects(send('Action', '/', { detail: 'x'.repeat(2048) }))
assert.throws(() => tracker('http://example.org', 'wd_demo'))
assert.equal(calls, 1)
