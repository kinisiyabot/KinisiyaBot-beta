import assert from 'node:assert/strict'
import { test } from 'node:test'
import { proto } from '@whiskeysockets/baileys'
import { all } from '../plugins/_templateResponse.js'

const buttonMessage = (id, text) => {
  const m = {
    isBaileys: false,
    chat: '120363430139865992@g.us',
    sender: '172048387182781@lid',
    key: { id: 'BTN1', remoteJid: '120363430139865992@g.us' },
    message: proto.Message.fromObject({
      interactiveResponseMessage: {
        nativeFlowResponseMessage: { name: 'quick_reply', paramsJson: JSON.stringify({ id }) },
        body: { text: text || id },
      },
    }),
    reply: async () => {},
  }
  m.text = text || id
  return m
}

const fakeConn = () => {
  const emitted = []
  return {
    emitted,
    prefix: new RegExp('^[#!./-]'),
    user: { id: '212675036009:33@s.whatsapp.net', jid: '212675036009@s.whatsapp.net' },
    ev: { emit: (event, payload) => emitted.push({ event, payload }) },
  }
}

test('a button whose id is already a full command is not re-emitted', async () => {
  global.plugins = { 'menu.js': { command: ['اوامر'] } }
  global.prefix = ['.']
  const conn = fakeConn()
  await all.call(conn, buttonMessage('.اوامر'), {})
  assert.equal(conn.emitted.length, 0, 'the normal dispatch already runs .اوامر')
})

test('a button whose id lacks the prefix is still re-emitted once', async () => {
  global.plugins = { 'quiz.js': { command: /^(answer_.+)$/i } }
  global.prefix = ['.']
  const conn = fakeConn()
  await all.call(conn, buttonMessage('answer_3'), {})
  assert.equal(conn.emitted.length, 1)
  assert.equal(conn.emitted[0].event, 'messages.upsert')
})

test('an unknown button id is answered instead of staying silent', async () => {
  global.plugins = { 'menu.js': { command: ['اوامر'] } }
  global.prefix = ['.']
  const conn = fakeConn()
  const replies = []
  const m = buttonMessage('.لا_يوجد')
  m.reply = async (text) => replies.push(text)
  await all.call(conn, m, {})
  assert.equal(conn.emitted.length, 0)
  assert.equal(replies.length, 1)
})
