import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../plugins/ai-toggle.js'

const BOT_JID = 'bot@s.whatsapp.net'

function setup(chat = {}) {
  const settings = { ai: false }
  global.db = { data: { settings: { [BOT_JID]: settings }, chats: {} } }
  const replies = []
  const conn = { user: { jid: BOT_JID } }
  const m = { reply: async (text) => { replies.push(text) } }
  return { chat, settings, replies, conn, m }
}

test('ai-toggle toggles the current chat and the global flag', async () => {
  const { chat, settings, replies, conn, m } = setup()

  await handler(m, { conn, args: ['on'], usedPrefix: '.', command: 'ai', chat })
  assert.equal(chat.miku, true)
  assert.match(replies.at(-1), /تفعيل/)

  await handler(m, { conn, args: ['off'], usedPrefix: '.', command: 'ai', chat })
  assert.equal(chat.miku, false)
  assert.match(replies.at(-1), /تعطيل/)

  await handler(m, { conn, args: ['global', 'on'], usedPrefix: '.', command: 'ai', chat })
  assert.equal(settings.ai, true)
  assert.match(replies.at(-1), /كل المحادثات/)

  await handler(m, { conn, args: ['status'], usedPrefix: '.', command: 'ai', chat })
  assert.match(replies.at(-1), /هذه المحادثة/)
  assert.match(replies.at(-1), /كل المحادثات/)
})
