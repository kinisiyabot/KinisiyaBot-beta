import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { acquireSessionLock, disconnectPolicy, readSessionLock } from '../lib/session-guard.js'

test('401/403/419 are terminal and never reconnect', () => {
  for (const code of [401, 403, 419]) {
    const decision = disconnectPolicy(code)
    assert.equal(decision.action, 'stop', `code ${code}`)
    assert.equal(decision.loggedOut, true)
  }
})

test('515 restarts immediately with the same credentials', () => {
  const decision = disconnectPolicy(515)
  assert.equal(decision.action, 'reconnect')
  assert.equal(decision.delay, 0)
  assert.equal(decision.reason, 'restart-required')
})

test('440 backs off instead of fighting the other socket', () => {
  const decision = disconnectPolicy(440)
  assert.equal(decision.action, 'reconnect')
  assert.ok(decision.delay >= 5000)
})

test('unknown disconnects use bounded exponential backoff', () => {
  assert.equal(disconnectPolicy(0, 0).delay, 1000)
  assert.equal(disconnectPolicy(0, 3).delay, 8000)
  assert.equal(disconnectPolicy(0, 99).delay, 30000)
})

test('a live process blocks a second lock owner', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kinisiya-session-'))
  writeFileSync(join(dir, '.kinisiya.lock'), JSON.stringify({ pid: process.pid }))
  assert.throws(() => acquireSessionLock(dir, { pid: process.pid + 1 }), /already used/)
  rmSync(dir, { recursive: true, force: true })
})

test('a stale lock is replaced and released', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kinisiya-session-'))
  writeFileSync(join(dir, '.kinisiya.lock'), JSON.stringify({ pid: 999999 }))
  const release = acquireSessionLock(dir, { pid: process.pid })
  assert.equal(readSessionLock(dir).pid, process.pid)
  release()
  assert.equal(readSessionLock(dir), null)
  rmSync(dir, { recursive: true, force: true })
})
