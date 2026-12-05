import assert from 'node:assert/strict'
import { test } from 'node:test'
import { proto, generateWAMessageFromContent } from '@whiskeysockets/baileys'
import { buildInteractiveMessage, serialize } from '../lib/simple.js'
import { prepareRelayMessage, nativeFlowNodes, wrapInteractiveMessage } from '../lib/interactive.js'

serialize()

const buttons = [
  { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'yes', id: '.ok' }) }
]

const im = {
  body: { text: 'مرحبا' },
  footer: { text: 'فوتر' },
  nativeFlowMessage: {
    buttons: [{ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'أ', id: '.answer_A' }) }],
    messageParamsJson: '',
  },
}

test('the send path wraps buttons the way the old working bot did', () => {
  const msg = generateWAMessageFromContent('212675036009@s.whatsapp.net', wrapInteractiveMessage(im), {
    userJid: '212693863911@s.whatsapp.net',
  })
  const dec = proto.Message.toObject(proto.Message.decode(proto.Message.encode(msg.message).finish()))

  // الغلاف والموضع هما جوهر الإصلاح: خارجه يصل الزر كبطاقة صامتة.
  assert.deepEqual(Object.keys(dec), ['viewOnceMessage'])
  const inner = dec.viewOnceMessage.message
  assert.equal(inner.messageContextInfo.deviceListMetadataVersion, 2)
  assert.equal(inner.interactiveMessage.nativeFlowMessage.buttons.length, 1)
  assert.equal(JSON.parse(inner.interactiveMessage.nativeFlowMessage.buttons[0].buttonParamsJson).id, '.answer_A')
})

test('prepareRelayMessage keeps the wrapper and adds the native_flow nodes', () => {
  const { message, options } = prepareRelayMessage('212675036009@s.whatsapp.net', {
    viewOnceMessage: { message: { interactiveMessage: im } },
  })
  const msg = generateWAMessageFromContent('212675036009@s.whatsapp.net', message, {
    userJid: '212693863911@s.whatsapp.net',
  })
  const dec = proto.Message.toObject(proto.Message.decode(proto.Message.encode(msg.message).finish()))

  const inner = dec.viewOnceMessage?.message
  assert.ok(inner, 'the viewOnce wrapper must be preserved')
  assert.equal(inner.messageContextInfo.deviceListMetadataVersion, 2)
  assert.equal(inner.interactiveMessage.nativeFlowMessage.buttons.length, 1)

  // عقد native_flow + bot للرسائل الخاصة: بدونها يُرسَل الزر بلا وظيفة.
  assert.deepEqual(options.additionalNodes.map((n) => n.tag), ['biz', 'bot'])
  const biz = options.additionalNodes[0]
  assert.equal(biz.content[0].tag, 'interactive')
  assert.equal(biz.content[0].attrs.type, 'native_flow')
  assert.equal(biz.content[0].content[0].attrs.name, 'mixed')
  assert.match(biz.content[1].attrs.decision_id, /^[0-9a-f]{40}$/)
  assert.deepEqual(biz.content[1].content, [{ tag: 'decision_source', attrs: { value: 'df' } }])
})

test('groups get the biz node but not the bot node', () => {
  const { options } = prepareRelayMessage('123@g.us', { interactiveMessage: im })
  assert.deepEqual(options.additionalNodes.map((n) => n.tag), ['biz'])
})

test('channels and status get no native_flow nodes', () => {
  assert.deepEqual(nativeFlowNodes('1@newsletter'), [])
  assert.deepEqual(nativeFlowNodes('status@broadcast'), [])
  const { options } = prepareRelayMessage('1@newsletter', { interactiveMessage: im })
  assert.equal(options.additionalNodes, undefined)
})

test('a caller-provided biz node is not duplicated', () => {
  const custom = { tag: 'biz', attrs: {}, content: [] }
  const { options } = prepareRelayMessage('123@g.us', { interactiveMessage: im }, { additionalNodes: [custom] })
  assert.deepEqual(options.additionalNodes, [custom])
})

test('non-interactive messages are passed through untouched', () => {
  const photo = { viewOnceMessage: { message: { imageMessage: { url: 'x' } } } }
  const { message, options } = prepareRelayMessage('123@g.us', photo)
  assert.equal(message, photo)
  assert.equal(options.additionalNodes, undefined)

  const plain = { conversation: 'hi' }
  assert.equal(prepareRelayMessage('123@g.us', plain).message, plain)
})

test('nativeFlowNodes carries the native_flow stanza the library expects', () => {
  const biz = nativeFlowNodes('1@g.us')[0]
  assert.equal(biz.tag, 'biz')
  assert.equal(biz.attrs.actual_actors, '2')
  assert.equal(biz.attrs.host_storage, '2')
  assert.ok(biz.attrs.privacy_mode_ts)
  assert.equal(biz.content[1].tag, 'quality_control')
  assert.equal(biz.content[1].attrs.source_type, 'third_party')
  assert.match(biz.content[1].attrs.decision_id, /^[0-9a-f]{40}$/)
})

test('buildInteractiveMessage maps content into a nativeFlow interactiveMessage', () => {
  const { interactiveMessage: im, imageSource } = buildInteractiveMessage({
    text: 'hello',
    title: 'T',
    subtitle: 'S',
    footer: 'F',
    interactiveButtons: buttons
  })
  assert.equal(im.body.text, 'hello')
  assert.equal(im.header.title, 'T')
  assert.equal(im.header.subtitle, 'S')
  assert.equal(im.footer.text, 'F')
  assert.equal(im.header.hasMediaAttachment, false)
  assert.equal(im.nativeFlowMessage.buttons.length, 1)
  assert.equal(imageSource, null)
})

test('buildInteractiveMessage prefers caption and detects media', () => {
  const a = buildInteractiveMessage({ caption: 'cap', interactiveButtons: buttons })
  assert.equal(a.interactiveMessage.body.text, 'cap')

  const b = buildInteractiveMessage({ image: { url: 'http://x/y.jpg' }, interactiveButtons: buttons })
  assert.deepEqual(b.imageSource, { url: 'http://x/y.jpg' })

  const c = buildInteractiveMessage({ product: { productImage: { url: 'http://x/p.jpg' } }, interactiveButtons: buttons })
  assert.deepEqual(c.imageSource, { url: 'http://x/p.jpg' })
})

test('incoming button/list replies resolve to m.text', () => {
  const M = proto.WebMessageInfo
  const mk = (message) => M.fromObject({ key: { remoteJid: '1@s.whatsapp.net', fromMe: false }, message })

  assert.equal(mk({ buttonsResponseMessage: { selectedButtonId: '.owner' } }).text, '.owner')
  assert.equal(mk({ listResponseMessage: { singleSelectReply: { selectedRowId: '.قسم_الكل' } } }).text, '.قسم_الكل')
  assert.equal(mk({ templateButtonReplyMessage: { selectedId: '.cmd' } }).text, '.cmd')
  assert.equal(
    mk({ interactiveResponseMessage: { nativeFlowResponseMessage: { paramsJson: JSON.stringify({ id: '.selfheal 3' }) } } }).text,
    '.selfheal 3'
  )
  assert.equal(mk({ conversation: 'مرحبا' }).text, 'مرحبا')
})

test('text getter unwraps viewOnce-wrapped button replies', () => {
  const M = proto.WebMessageInfo
  const wrapped = M.fromObject({
    key: { remoteJid: '1@s.whatsapp.net', fromMe: false },
    message: {
      viewOnceMessage: {
        message: {
          messageContextInfo: {},
          interactiveResponseMessage: {
            nativeFlowResponseMessage: { paramsJson: JSON.stringify({ id: '.menu' }) }
          }
        }
      }
    }
  })
  assert.equal(wrapped.text, '.menu')
})
