import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'index.js'), 'utf8')

// الـsocket كيرمي connection.update (مثلاً فشل الإقران) قبل ما يوصل التنفيذ
// للسطور اللي تحت، فإلا تعرّفت هاد المتغيرات بعد makeWASocket كتطلع
// ReferenceError: Cannot access 'loggedOut' before initialization ويموت البوت.
test('connection state is declared before the socket is created', () => {
  const socketAt = src.indexOf('global.conn = makeWASocket(connectionOptions);')
  assert.ok(socketAt > -1, 'socket creation must stay in index.js')

  for (const name of ['reconnectAttempts', 'reconnectTimer', 'loggedOut']) {
    const declaredAt = src.indexOf(`let ${name}`)
    assert.ok(declaredAt > -1, `${name} must be declared`)
    assert.ok(declaredAt < socketAt, `${name} must be declared before makeWASocket (TDZ crash)`)
  }
})
