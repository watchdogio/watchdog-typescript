import assert from 'node:assert/strict'
import { tracker } from './dist/watchdog.js'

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
// Client behavior with an isolated transport.
const sent = []
const client = tracker('https://example.org/insights', 'wd_demo', {
  fetch: async (_, init) => {
    assert.equal(init.referrerPolicy, 'no-referrer')
    assert.ok(init.signal)
    sent.push(JSON.parse(init.body))
    return new Response(null, { status: 202 })
  },
})
const view = { name: 'pageview', path: '/catalog' }
assert.equal(await client.pageview('/catalog'), 202)
assert.deepEqual(sent[0].events, [{ ...view, props: {} }])
await client.batch(Array(10).fill(view))
assert.equal(sent[1].events.length, 10)
for (const events of [[], Array(11).fill(view), [view, { ...view, path: '/#x' }]]) {
  await assert.rejects(client.batch(events))
}
await assert.rejects(client('Buy', '/', { quantity: 1 }))
await assert.rejects(client('Buy', '/', new Date()))
assert.throws(() => tracker('https://user@example.org/', 'site'))
assert.equal(sent.length, 2)
