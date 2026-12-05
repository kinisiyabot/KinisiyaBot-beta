import assert from 'node:assert/strict'
import { test } from 'node:test'
import { proto, generateWAMessageFromContent } from '@whiskeysockets/baileys'
import { prepareRelayMessage } from '../lib/interactive.js'

// يمرّر الرسالة على الشبكة كما يفعل relayMessage ثم يفكّها.
const overTheWire = (message, jid = '212675036009@s.whatsapp.net') => {
  const { message: prepared, options } = prepareRelayMessage(jid, message)
  const msg = generateWAMessageFromContent(jid, prepared, {
    userJid: '212693863911@s.whatsapp.net',
  })
  return {
    dec: proto.Message.decode(proto.Message.encode(msg.message).finish()),
    options,
  }
}

const im = {
  body: { text: 'سؤال' },
  footer: { text: 'فوتر' },
  nativeFlowMessage: {
    buttons: [{ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'أ', id: '.answer_A' }) }],
    messageParamsJson: '',
  },
}

const hasBiz = (options) => (options.additionalNodes || []).some((n) => n.tag === 'biz')

test('a wrapped plugin button message keeps the wrapper and gets the inner context', () => {
  const { dec, options } = overTheWire({ viewOnceMessage: { message: { interactiveMessage: im } } })
  const inner = dec.viewOnceMessage?.message
  assert.ok(inner, 'the viewOnce wrapper is preserved')
  assert.equal(inner.messageContextInfo?.deviceListMetadataVersion, 2)
  assert.equal(inner.interactiveMessage.nativeFlowMessage.buttons.length, 1)
  assert.equal(JSON.parse(inner.interactiveMessage.nativeFlowMessage.buttons[0].buttonParamsJson).display_text, 'أ')
  assert.ok(hasBiz(options), 'the biz native_flow node must be attached')
})

test('a top-level button message stays top-level and gets the native_flow nodes', () => {
  const { dec, options } = overTheWire({ interactiveMessage: im })
  assert.equal(dec.messageContextInfo?.deviceListMetadataVersion, 2)
  assert.equal(dec.interactiveMessage.nativeFlowMessage.buttons.length, 1)
  assert.ok(hasBiz(options))
})

test('nested wrappers keep their shape and gain the context at the inner level', () => {
  const { dec, options } = overTheWire({
    ephemeralMessage: { message: { viewOnceMessage: { message: { interactiveMessage: im } } } },
  })
  const inner = dec.ephemeralMessage?.message?.viewOnceMessage?.message
  assert.equal(inner?.messageContextInfo?.deviceListMetadataVersion, 2)
  assert.equal(inner?.interactiveMessage?.nativeFlowMessage?.buttons?.length, 1)
  assert.ok(hasBiz(options))
})

test('a real view-once photo is not rewritten and gets no nodes', () => {
  const { dec, options } = overTheWire({ viewOnceMessage: { message: { imageMessage: { url: 'https://x/y.jpg' } } } })
  assert.ok(dec.viewOnceMessage?.message?.imageMessage)
  assert.ok(!hasBiz(options))
})

test('plain text is untouched and gets no nodes', () => {
  const { dec, options } = overTheWire({ conversation: 'مرحبا' })
  assert.equal(dec.conversation, 'مرحبا')
  assert.ok(!dec.interactiveMessage)
  assert.ok(!hasBiz(options))
})

test('the menu shape keeps its buttons and gains the native_flow nodes', () => {
  const { dec, options } = overTheWire({
    interactiveMessage: {
      body: { text: 'قائمة' },
      footer: { text: '' },
      nativeFlowMessage: {
        buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'الأقسام', sections: [] }) }],
        messageParamsJson: '',
      },
    },
  })
  assert.equal(dec.interactiveMessage.nativeFlowMessage.buttons[0].name, 'single_select')
  assert.ok(hasBiz(options))
})
