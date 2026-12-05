import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buttonLabels,
  ctaUrl,
  normalizeLegacyButtons,
  quickReply,
  toNativeFlowButton,
} from '../lib/buttons.js'
import { prepareInteractiveMessage } from '../lib/interactive.js'

test('legacy Baileys buttons become nativeFlow quick replies', () => {
  const content = normalizeLegacyButtons({
    text: 'اختر',
    buttons: [
      { buttonId: '.a', buttonText: { displayText: 'أ' }, type: 1 },
      { buttonId: '.b', buttonText: { displayText: 'ب' }, type: 1 },
    ],
  })
  assert.equal(content.buttons, undefined)
  assert.equal(content.interactiveButtons.length, 2)
  assert.equal(content.interactiveButtons[0].name, 'quick_reply')
  assert.deepEqual(JSON.parse(content.interactiveButtons[0].buttonParamsJson), {
    display_text: 'أ',
    id: '.a',
  })
})

test('templateButtons quickReplyButton becomes a quick reply', () => {
  const content = normalizeLegacyButtons({
    text: 'اختر',
    templateButtons: [{ quickReplyButton: { displayText: 'نعم', id: '.yes' } }],
  })
  assert.equal(content.interactiveButtons[0].name, 'quick_reply')
  assert.deepEqual(JSON.parse(content.interactiveButtons[0].buttonParamsJson), {
    display_text: 'نعم',
    id: '.yes',
  })
})

test('url buttons become cta_url and keep the link', () => {
  const button = toNativeFlowButton({ urlButton: { displayText: 'القناة', url: 'https://example.com' } })
  assert.equal(button.name, 'cta_url')
  const params = JSON.parse(button.buttonParamsJson)
  assert.equal(params.url, 'https://example.com')
  assert.equal(params.merchant_url, 'https://example.com')
})

test('legacy type 2 buttons use buttonId as the URL', () => {
  const button = toNativeFlowButton({
    buttonId: 'https://example.com/x',
    buttonText: { displayText: 'افتح' },
    type: 2,
  })
  assert.equal(button.name, 'cta_url')
  assert.equal(JSON.parse(button.buttonParamsJson).url, 'https://example.com/x')
})

test('a listMessage buttonText object becomes the select label', () => {
  const content = normalizeLegacyButtons({
    text: 'اختر',
    listMessage: {
      title: 'القائمة',
      buttonText: { displayText: 'اعرض القائمة' },
      sections: [{ title: 'قسم', rows: [{ title: 'صف', rowId: '.row' }] }],
    },
  })
  const params = JSON.parse(content.interactiveButtons[0].buttonParamsJson)
  assert.equal(params.title, 'اعرض القائمة')
})

test('a listMessage becomes a single_select button', () => {
  const content = normalizeLegacyButtons({
    text: 'اختر',
    listMessage: {
      title: 'القائمة',
      buttonText: 'عرض',
      sections: [{ title: 'قسم', rows: [{ title: 'صف', rowId: '.row' }] }],
    },
  })
  assert.equal(content.interactiveButtons[0].name, 'single_select')
  const params = JSON.parse(content.interactiveButtons[0].buttonParamsJson)
  assert.equal(params.title, 'عرض')
  assert.equal(params.sections[0].rows[0].id, '.row')
})

test('direct sections with rowId are normalized to id', () => {
  const content = normalizeLegacyButtons({
    text: 'اختر',
    buttonText: 'عرض',
    sections: [{ title: 'قسم', rows: [{ title: 'صف', rowId: '.row' }] }],
  })
  assert.equal(content.sections, undefined)
  assert.equal(content.interactiveButtons[0].name, 'single_select')
  const params = JSON.parse(content.interactiveButtons[0].buttonParamsJson)
  assert.equal(params.sections[0].rows[0].id, '.row')
})

test('existing nativeFlow buttons are left valid', () => {
  const native = quickReply('نعم', '.yes')
  const content = normalizeLegacyButtons({ text: 'اختر', interactiveButtons: [native] })
  assert.deepEqual(content.interactiveButtons, [native])
})

test('an empty messageParamsJson becomes a valid empty object', () => {
  const out = prepareInteractiveMessage({
    interactiveMessage: {
      body: { text: 'hi' },
      nativeFlowMessage: { buttons: [quickReply('نعم', '.yes')], messageParamsJson: '' },
    },
  })
  assert.equal(out.interactiveMessage.nativeFlowMessage.messageParamsJson, '{}')
})

test('buttonLabels reads display_text from every shape', () => {
  assert.deepEqual(buttonLabels([quickReply('نعم', '.yes'), ctaUrl('القناة', 'https://x')]), ['نعم', 'القناة'])
})
