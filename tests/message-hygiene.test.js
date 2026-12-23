import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isStale, messageAgeMs } from '../lib/freshness.js'
import { startPresence } from '../lib/presence.js'
import { createIdleWatcher } from '../lib/idle-watch.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const messageAt = (secondsAgo, now) => ({ messageTimestamp: Math.floor((now - secondsAgo * 1000) / 1000) })

test('a message from the offline backlog is stale', () => {
    const now = Date.now()
    assert.equal(isStale(messageAt(3 * 3600, now), { maxAgeMs: 120000, connectedAt: 0, now }), true)
    assert.equal(isStale(messageAt(30, now), { maxAgeMs: 120000, connectedAt: 0, now }), false)
})

test('a just-opened connection drops anything older than the grace window', () => {
    const now = Date.now()
    const connectedAt = now - 1000
    assert.equal(isStale(messageAt(10, now), { maxAgeMs: 120000, graceMs: 5000, connectedAt, now }), true)
    assert.equal(isStale(messageAt(1, now), { maxAgeMs: 120000, graceMs: 5000, connectedAt, now }), false)
})

test('stale filtering can be disabled and tolerates missing timestamps', () => {
    assert.equal(isStale(messageAt(9999), { maxAgeMs: 0 }), false)
    assert.equal(isStale({}, { maxAgeMs: 1000 }), false)
    assert.equal(isStale({ messageTimestamp: { low: Math.floor(Date.now() / 1000) - 5 } }, { maxAgeMs: 1000, connectedAt: 0 }), true)
    assert.ok(messageAgeMs(messageAt(60, Date.now())) >= 59000)
})

test('typing presence starts, refreshes and ends with paused', async () => {
    const calls = []
    const conn = { sendPresenceUpdate: async (state, jid) => calls.push(`${state}:${jid}`) }
    const stop = startPresence(conn, 'g@g.us', { refreshMs: 15, maxMs: 500 })
    assert.deepEqual(calls, ['composing:g@g.us'])
    await sleep(40)
    assert.ok(calls.filter((c) => c === 'composing:g@g.us').length >= 2)
    stop()
    assert.equal(calls.at(-1), 'paused:g@g.us')
    const after = calls.length
    await sleep(40)
    assert.equal(calls.length, after, 'no updates after stop')
})

test('presence never throws on a broken socket', () => {
    const conn = { sendPresenceUpdate: () => { throw new Error('socket closed') } }
    const stop = startPresence(conn, 'g@g.us', { refreshMs: 10, maxMs: 20 })
    assert.doesNotThrow(() => stop())
})

test('idle watcher nudges a quiet group once, then respects the cooldown', async () => {
    let clock = 0
    const sent = []
    const presences = []
    const watcher = createIdleWatcher({
        getChats: () => ['g1@g.us', 'private@s.whatsapp.net'],
        sendMessage: async (jid) => sent.push(jid),
        sendPresence: (state, jid) => presences.push(`${state}:${jid}`),
        thresholdMs: 1000,
        cooldownMs: 5000,
        now: () => clock,
    })

    watcher.touch('g1@g.us')
    watcher.touch('private@s.whatsapp.net')

    clock = 500
    assert.equal(watcher.tick(), 0, 'below threshold')
    clock = 2000
    assert.equal(watcher.tick(), 1, 'quiet group nudged')
    await sleep(1)
    assert.deepEqual(sent, ['g1@g.us'], 'private chats are never nudged')
    assert.deepEqual(presences, ['recording:g1@g.us'])

    clock = 3000
    assert.equal(watcher.tick(), 0, 'cooldown')
    clock = 8000
    assert.equal(watcher.tick(), 1, 'cooldown expired')
})

test('idle watcher survives a failing send and a broken chat list', async () => {
    let clock = 0
    const watcher = createIdleWatcher({
        getChats: () => ['g@g.us'],
        sendMessage: async () => {
            throw new Error('send failed')
        },
        thresholdMs: 10,
        cooldownMs: 100,
        now: () => clock,
    })
    watcher.touch('g@g.us')
    clock = 100
    assert.equal(watcher.tick(), 1)
    await sleep(5)

    const broken = createIdleWatcher({ getChats: () => { throw new Error('no db') } })
    assert.equal(broken.tick(), 0)
})

test('handler wires the stale filter and the typing presence', () => {
    const source = fs.readFileSync(path.join(ROOT, 'handler.js'), 'utf8')
    assert.match(source, /if \(isStale\(m\)\)/)
    assert.match(source, /startPresence\(this, m\.chat/)
    assert.match(source, /stopTyping\(\)/)
    const index = fs.readFileSync(path.join(ROOT, 'index.js'), 'utf8')
    assert.match(index, /global\.__connectionOpenedAt = Date\.now\(\)/)
    assert.match(index, /startIdleWatch\(active\)/)
})
