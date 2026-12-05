/**
 * Central button normalization.
 *
 * Plugins in this repo use three different button shapes:
 *   1. nativeFlow: { name: 'quick_reply', buttonParamsJson: '{"display_text":"...","id":"..."}' }
 *   2. legacy Baileys: { buttonId, buttonText: { displayText }, type }
 *   3. template: { quickReplyButton: { displayText, id } } / { urlButton: { ... } }
 *
 * Baileys only understands (1) once it is wrapped in an interactiveMessage.
 * Passing (2) or (3) to sendMessage silently sends a card with no buttons.
 * This module converts every shape to (1) before the send path runs.
 */

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

export const isNativeFlowButton = (button) =>
  isObject(button) && typeof button.name === 'string' && typeof button.buttonParamsJson === 'string'

const json = (value) => JSON.stringify(value)

export function quickReply(text, id) {
  return {
    name: 'quick_reply',
    buttonParamsJson: json({ display_text: String(text ?? id ?? '…'), id: String(id ?? text ?? '') }),
  }
}

export function ctaUrl(text, url) {
  return {
    name: 'cta_url',
    buttonParamsJson: json({ display_text: String(text ?? '…'), url: String(url ?? ''), merchant_url: String(url ?? '') }),
  }
}

export function ctaCall(text, phoneNumber) {
  return {
    name: 'cta_call',
    buttonParamsJson: json({ display_text: String(text ?? '…'), phone_number: String(phoneNumber ?? '') }),
  }
}

export function ctaCopy(text, copyCode) {
  return {
    name: 'cta_copy',
    buttonParamsJson: json({ display_text: String(text ?? '…'), copy_code: String(copyCode ?? '') }),
  }
}

function normalizeSections(sections = []) {
  if (!Array.isArray(sections)) return []
  return sections
    .map((section) => ({
      title: String(section?.title ?? section?.header ?? ''),
      rows: (Array.isArray(section?.rows) ? section.rows : [])
        .map((row) => ({
          title: String(row?.title ?? row?.header ?? ''),
          description: String(row?.description ?? ''),
          id: String(row?.id ?? row?.rowId ?? row?.buttonId ?? ''),
        }))
        .filter((row) => row.id),
    }))
    .filter((section) => section.rows.length)
}

export function singleSelect(title, sections) {
  return {
    name: 'single_select',
    buttonParamsJson: json({ title: String(title ?? '…'), sections: normalizeSections(sections) }),
  }
}

export function toNativeFlowButton(button) {
  if (!button) return null
  if (isNativeFlowButton(button)) return button

  if (Array.isArray(button)) {
    const [text, id] = button
    return id ? quickReply(text ?? id, id) : null
  }
  if (!isObject(button)) return null

  if (button.quickReplyButton) {
    const b = button.quickReplyButton
    const id = b.id ?? b.buttonId ?? b.value
    return id ? quickReply(b.displayText ?? b.text ?? id, id) : null
  }
  if (button.urlButton) {
    const b = button.urlButton
    return b.url ? ctaUrl(b.displayText ?? b.text ?? b.url, b.url) : null
  }
  if (button.callButton) {
    const b = button.callButton
    return ctaCall(b.displayText ?? b.text ?? '…', b.phoneNumber ?? b.phone)
  }
  if (button.copyButton) {
    const b = button.copyButton
    return ctaCopy(b.displayText ?? b.text ?? '…', b.copyCode ?? b.code)
  }

  const text = button.buttonText?.displayText ?? button.displayText ?? button.text ?? button.title ?? button.name
  const id = button.buttonId ?? button.id ?? button.value
  const type = Number(button.type)
  const url = button.url ?? button.link ?? (type === 2 ? button.buttonId : undefined)

  if (type === 2 || url) return ctaUrl(text ?? url ?? '…', url)
  if (type === 3) return ctaCall(text ?? '…', button.phoneNumber ?? button.phone ?? button.buttonId)
  if (type === 4) return ctaCopy(text ?? '…', button.copyCode ?? button.code ?? id)
  if (id) return quickReply(text ?? id, id)
  return null
}

function listToButton(listMessage) {
  if (!isObject(listMessage)) return null
  const sections = Array.isArray(listMessage.sections) ? listMessage.sections : []
  const label = listMessage.buttonText?.displayText ?? listMessage.buttonText ?? listMessage.title ?? 'اختر'
  return singleSelect(label, sections)
}

/**
 * Returns a shallow copy of `content` with `interactiveButtons` populated.
 * Non-object content (text, buffers, media) is returned untouched.
 * Existing nativeFlow `interactiveButtons` are normalized in place.
 */
export function normalizeLegacyButtons(content) {
  if (!isObject(content)) return content

  if (Array.isArray(content.interactiveButtons) && content.interactiveButtons.length) {
    return {
      ...content,
      // Keep unknown objects so callers can still see that buttons were
      // requested; the send path will report the real Baileys error.
      interactiveButtons: content.interactiveButtons.map((button) => toNativeFlowButton(button) || button).filter(Boolean),
    }
  }

  let source = null
  if (Array.isArray(content.buttons) && content.buttons.length) source = content.buttons
  else if (Array.isArray(content.templateButtons) && content.templateButtons.length) source = content.templateButtons
  else if (Array.isArray(content.hydratedButtons) && content.hydratedButtons.length) source = content.hydratedButtons
  else if (Array.isArray(content.templateMessage?.hydratedTemplate?.hydratedButtons)) {
    source = content.templateMessage.hydratedTemplate.hydratedButtons
  } else if (Array.isArray(content.buttonsMessage?.buttons) && content.buttonsMessage.buttons.length) {
    source = content.buttonsMessage.buttons
  }

  let buttons = source ? source.map(toNativeFlowButton).filter(Boolean) : []
  if (!buttons.length) {
    const list = content.listMessage || (Array.isArray(content.sections) ? content : null)
    const listButton = list ? listToButton(list.listMessage || list) : null
    if (listButton) buttons = [listButton]
  }
  if (!buttons.length) return content

  const {
    buttons: _buttons,
    templateButtons: _templateButtons,
    hydratedButtons: _hydratedButtons,
    templateMessage: _templateMessage,
    buttonsMessage: _buttonsMessage,
    listMessage: _listMessage,
    sections: _sections,
    ...rest
  } = content

  return {
    ...rest,
    text: content.text ?? content.caption ?? content.buttonsMessage?.contentText ?? content.listMessage?.description ?? '',
    footer: content.footer ?? content.buttonsMessage?.footerText ?? content.listMessage?.footerText ?? '',
    title: content.title ?? content.buttonsMessage?.headerText ?? content.listMessage?.title ?? '',
    interactiveButtons: buttons,
  }
}

/**
 * The only button send helper plugins should import. It normalizes every
 * legacy shape and routes through the central sendMessage override.
 */
export async function sendButtons(conn, jid, { text = '', footer = '', title = '', subtitle = '', image, video, document, mentions, contextInfo, buttons = [], quoted, ...options } = {}) {
  const interactiveButtons = buttons.map(toNativeFlowButton).filter(Boolean)
  const content = { text, footer, title, subtitle, interactiveButtons }
  if (image) content.image = image
  if (video) content.video = video
  if (document) content.document = document
  if (mentions) content.mentions = mentions
  if (contextInfo) content.contextInfo = contextInfo
  return conn.sendMessage(jid, content, { quoted, ...options })
}

export function buttonLabels(buttons = []) {
  const labels = []
  for (const button of buttons) {
    const native = toNativeFlowButton(button)
    if (!native) continue
    try {
      const params = JSON.parse(native.buttonParamsJson)
      const label = params.display_text || params.title
      if (label) labels.push(String(label))
    } catch {
      // Ignore malformed params; the send path will surface the real error.
    }
  }
  return labels
}
