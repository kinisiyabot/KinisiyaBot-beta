import test from 'node:test'
import assert from 'node:assert/strict'
import { commandPolicy, privateCommandNotice } from '../lib/command-policy.js'

test('commands are allowed in groups', () => {
  const policy = commandPolicy({ isGroup: true, isOwner: false, isROwner: false })
  assert.equal(policy.allow, true)
  assert.equal(policy.reason, 'group')
})

test('private commands are blocked for normal users', () => {
  const policy = commandPolicy({ isGroup: false, isOwner: false, isROwner: false })
  assert.equal(policy.allow, false)
  assert.equal(policy.reason, 'private-owner-only')
  assert.match(privateCommandNotice(), /المطور|للمطور/)
})

test('private commands are allowed for the developer', () => {
  assert.equal(commandPolicy({ isGroup: false, isOwner: true }).allow, true)
  assert.equal(commandPolicy({ isGroup: false, isROwner: true }).allow, true)
})
