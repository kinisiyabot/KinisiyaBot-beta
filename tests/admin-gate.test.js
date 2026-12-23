import assert from 'node:assert/strict'
import { test } from 'node:test'
import { proto } from '@whiskeysockets/baileys'
import { serialize, protoType } from '../lib/simple.js'

global.opts = {}
global.prefix = new RegExp('^[#!./-]')
global.owner = [['212693863911', 'OWNER', true]]
global.prems = []
global.loadDatabase = async () => {}
global.db = { data: { users: {}, chats: {}, settings: {}, stats: {} } }
global.plugins = {}

global.__filename = (value) => value
global.__dirname = (value) => value

protoType()
serialize()

const ran = []
global.plugins['admin-only.js'] = {
  command: /^admonly$/,
  admin: true,
  group: true,
  run: async () => { ran.push('ran') }
}

const GROUP = '120363000000000001@g.us'
const MEMBERS = [
  { id: '212600000005@s.whatsapp.net', admin: null },
  { id: '999@s.whatsapp.net', admin: 'admin' }
]

const sent = []
const conn = {
  user: { jid: '999@s.whatsapp.net', id: '999@s.whatsapp.net' },
  chats: {},
  sendMessage: async (jid, content) => { sent.push(content); return { key: { id: 'x' } } },
  reply: async (jid, text) => { sent.push({ text }); return { key: { id: 'x' } } },
  decodeJid: (j) => j,
  getName: async () => 'Tester',
  groupMetadata: async () => ({ id: GROUP, participants: MEMBERS }),
  logger: { info() {}, warn() {}, error() {}, debug() {} },
  pushMessage: async () => {}
}
global.conn = conn

const { handler } = await import('../handler.js')

function groupMsg(sender, id) {
  return proto.WebMessageInfo.fromObject({
    key: { remoteJid: GROUP, fromMe: false, id, participant: sender },
    message: { conversation: '.admonly' },
    pushName: 'Tester'
  })
}

async function run(sender, id) {
  ran.length = 0
  sent.length = 0
  await handler.call(conn, { messages: [groupMsg(sender, id)], type: 'notify' })
  await new Promise((r) => setTimeout(r, 300))
  return { ran: ran.length, text: sent.map((s) => s.text || s.caption || '').join(' ') }
}

test('a group admin can run an admin-only command', async () => {
  const out = await run('999@s.whatsapp.net', 'ADM0001')
  assert.equal(out.ran, 1)
})

test('the bot owner bypasses the admin gate', async () => {
  const out = await run('212693863911@s.whatsapp.net', 'ADM0002')
  assert.equal(out.ran, 1)
})

test('a plain member is refused with the admin notice', async () => {
  const out = await run('212600000005@s.whatsapp.net', 'ADM0003')
  assert.equal(out.ran, 0)
  assert.match(out.text, /مشرفي المجموعة|مشرف/)
})
