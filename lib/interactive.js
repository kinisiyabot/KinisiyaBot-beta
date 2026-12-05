// lib/interactive.js
// أزرار واتساب التفاعلية (interactiveMessage / nativeFlowMessage):
// تطبيع الغلاف + استخراج الردّ + بناء موحّد.
//
// الشكل الذي يعرضه واتساب فعلاً هو `viewOnceMessage.message.interactiveMessage`
// مع `messageContextInfo` في المستوى الداخلي (نفس شكل البوت القديم baileys-pro).
// الأزرار في المستوى الأعلى تصل كبطاقة صامتة في كثير من الإصدارات.
// نُبقي الغلاف إن وجد ونضيف الحقل الناقص فقط؛ وقراءة الردود تفكّ الأغلفة
// حتى يصل ضغط الزر إلى `_templateResponse` كأمر نصي.

import { randomBytes } from 'node:crypto'
import { buttonLabels } from './buttons.js'

// الأغلفة التي قد تُخفِي interactiveMessage بداخلها.
const WRAPPER_KEYS = [
  'viewOnceMessage',
  'viewOnceMessageV2',
  'viewOnceMessageV2Extension',
  'ephemeralMessage',
  'documentWithCaptionMessage',
]

// يفكّ الأغلفة المتداخلة ويعيد الرسالة الداخلية (بلا أغلفة).
export function unwrapMessage(message) {
  let msg = message
  for (let i = 0; i < 8; i++) {
    const key = WRAPPER_KEYS.find((k) => msg?.[k]?.message)
    if (!key) break
    msg = msg[key].message
  }
  return msg
}

// يستخرج interactiveMessage سواء كان في المستوى الأعلى أو ملفوفاً (بأي عدد
// من الأغلفة المتداخلة). يعيد { interactiveMessage, wrapper } حيث wrapper =
// مفتاح الغلاف الأعلى أو null.
export function findInteractiveMessage(message) {
  if (!message || typeof message !== 'object') return null
  if (message.interactiveMessage) return { interactiveMessage: message.interactiveMessage, wrapper: null }
  const wrapper = WRAPPER_KEYS.find((k) => message[k]?.message)
  if (!wrapper) return null
  const inner = unwrapMessage(message)
  if (inner && inner.interactiveMessage) return { interactiveMessage: inner.interactiveMessage, wrapper }
  return null
}

// يُضيف messageContextInfo الناقص إلى أي رسالة تحوي interactiveMessage.
//
// واتساب يحتاج `messageContextInfo.deviceListMetadata` مع
// `deviceListMetadataVersion: 2` لعرض أزرار الرسالة التفاعلية. بدونه تصل
// الرسالة كبطاقة بلا أزرار (أو لا تُعرض إطلاقاً) — وهذا ما كان يحدث: البلوجنات
// ترسل interactiveMessage بلا messageContextInfo، فتُسقط الأزرار.
// البوت القديم كان يضيفه دائماً، ولذلك كانت أزراره تعمل.
// يضيف الحقل عند أعمق غلاف (أو المستوى الأعلى) ولا يحذف الأغلفة.
export function ensureMessageContextInfo(message) {
  if (!message || typeof message !== 'object') return message
  if (!findInteractiveMessage(message)) return message
  // messageContextInfo يجب أن يجاور interactiveMessage في نفس المستوى، لذا
  // نضيفه عند أعمق غلاف (أو في المستوى الأعلى إن لم يوجد غلاف).
  const patch = (node) => {
    if (!node || typeof node !== 'object') return node
    const key = WRAPPER_KEYS.find((k) => node[k]?.message)
    if (key) {
      return { ...node, [key]: { ...node[key], message: patch(node[key].message) } }
    }
    if (node.messageContextInfo?.deviceListMetadataVersion === 2) return node
    const info = { deviceListMetadata: {}, deviceListMetadataVersion: 2, ...(node.messageContextInfo || {}) }
    info.deviceListMetadataVersion = 2
    return { ...node, messageContextInfo: info }
  }
  return patch(message)
}

// واتساب يعرض 3 أزرار مباشرة داخل المحادثة، والباقي داخل لوحة قابلة للتمرير
// يحكمها `messageParamsJson.bottom_sheet`. لا يُسقط الزائد. البوت القديم كان
// يرسل 5 أزرار مع `bottom_sheet` فتعمل كلها؛ أما تقليصها إلى 3 (كما كان هنا)
// فكان يحذف أزراراً حقيقية — خصوصاً `cta_url` — فيبدو الزر مفقوداً.
export const MAX_BUTTONS = 3
export const MAX_ROWS = 10

const parseParams = (button) => {
  try {
    const p = JSON.parse(button?.buttonParamsJson || '{}')
    return p && typeof p === 'object' ? p : {}
  } catch {
    return {}
  }
}

// يبني صفوف اللوحة من الأزرار التي تتجاوز الحدّ. صفوف `single_select` تُفرد
// ليعمل كل صفّ كزر مستقل؛ وأزرار `quick_reply`/`cta_copy` تُصبح صفوفاً
// بمعرّفاتها. أزرار `cta_url` لا تحمل معرّف أمر فتبقى في موضعها الأصلي.
function sheetRows(buttons) {
  const rows = []
  for (const b of buttons) {
    const p = parseParams(b)
    if (b?.name === 'single_select') {
      for (const s of p.sections || []) {
        for (const r of s.rows || []) {
          if (r?.id) rows.push({ title: r.title || r.header || '…', description: r.description || '', id: r.id })
        }
      }
    } else if (p.id) {
      rows.push({ title: p.display_text || p.title || p.id, description: '', id: p.id })
    }
  }
  return rows.slice(0, MAX_ROWS)
}

// يضيف `bottom_sheet` إلى `messageParamsJson` ليُظهر واتساب الأزرار الزائدة،
// ويترك الرسائل التي لا تتجاوز الحدّ كما هي تماماً.
export function normalizeMessageButtons(message, opts) {
  if (!message || typeof message !== 'object') return message
  if (!findInteractiveMessage(message)) return message
  const patch = (node) => {
    if (!node || typeof node !== 'object') return node
    const key = WRAPPER_KEYS.find((k) => node[k]?.message)
    if (key) return { ...node, [key]: { ...node[key], message: patch(node[key].message) } }
    const nf = node.interactiveMessage?.nativeFlowMessage
    if (!nf || !Array.isArray(nf.buttons)) return node
    const paramsJson = typeof nf.messageParamsJson === 'string' && !nf.messageParamsJson.trim() ? '{}' : nf.messageParamsJson
    if (nf.buttons.length <= MAX_BUTTONS) {
      if (paramsJson === nf.messageParamsJson) return node
      return {
        ...node,
        interactiveMessage: { ...node.interactiveMessage, nativeFlowMessage: { ...nf, messageParamsJson: paramsJson } },
      }
    }

    const rows = sheetRows(nf.buttons.slice(MAX_BUTTONS))
    if (!rows.length) return node

    let params = {}
    try {
      params = JSON.parse(nf.messageParamsJson || '{}')
    } catch {
      params = {}
    }
    if (!params || typeof params !== 'object') params = {}
    // لا نطمس bottom_sheet جاهزاً: menu.js يضبطه بقيم أدق.
    const sheet = params.bottom_sheet || {}
    const label = opts?.moreLabel || '📋 المزيد'
    params = {
      ...params,
      bottom_sheet: {
        in_thread_buttons_limit: MAX_BUTTONS,
        list_title: label,
        button_title: label,
        ...sheet,
      },
    }
    return {
      ...node,
      interactiveMessage: {
        ...node.interactiveMessage,
        nativeFlowMessage: { ...nf, messageParamsJson: JSON.stringify(params) },
      },
    }
  }
  return patch(message)
}

// تجهيز رسالة تفاعلية للإرسال: إضافة bottom_sheet عند اللزوم + messageContextInfo.
export function prepareInteractiveMessage(message, opts) {
  return ensureMessageContextInfo(normalizeMessageButtons(message, opts))
}

// الشكل الذي يعمل على واتساب — نسخة من البوت القديم (baileys-pro): الرسالة
// التفاعلية داخل `viewOnceMessage.message` و`messageContextInfo` في نفس
// المستوى الداخلي، لا في المستوى الأعلى. الأزرار المرسلة بلا هذا الغلاف تصل
// كبطاقة صامتة في كثير من الإصدارات.
export function wrapInteractiveMessage(interactiveMessage, { ContextInfo } = {}) {
  return {
    viewOnceMessage: {
      message: {
        messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2, ...(ContextInfo ? { ContextInfo } : {}) },
        interactiveMessage,
      },
    },
  }
}

// يطبّق تعديلاً على العقدة التي تحمل interactiveMessage، محافظاً على أي غلاف.
function patchInteractiveNode(message, patch) {
  if (!message || typeof message !== 'object') return message
  const key = WRAPPER_KEYS.find((k) => message[k]?.message)
  if (key) {
    return { ...message, [key]: { ...message[key], message: patchInteractiveNode(message[key].message, patch) } }
  }
  if (!message.interactiveMessage) return message
  return { ...message, ...patch(message) }
}

// العقد الإضافية التي ترافق رسالة native_flow. بايليس الرسمي لا يحقنها،
// فيصل الزر كبطاقة عادية: تُرسَل الرسالة بنجاح لكن ضغط الزر لا يفعل شيئاً.
// هذه هي نفس العقد التي يحقنها بايليس المعدّل/عميل واتساب الرسمي، بما فيها
// decision_id وdecision_source (بدونهما قد يُرفض العرض بصمت).
export function nativeFlowNodes(jid) {
  const biz = {
    tag: 'biz',
    attrs: {
      actual_actors: '2',
      host_storage: '2',
      privacy_mode_ts: String(Math.floor(Date.now() / 1000)),
    },
    content: [
      {
        tag: 'interactive',
        attrs: { type: 'native_flow', v: '1' },
        content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }],
      },
      {
        tag: 'quality_control',
        attrs: { decision_id: randomBytes(20).toString('hex'), source_type: 'third_party' },
        content: [{ tag: 'decision_source', attrs: { value: 'df' } }],
      },
    ],
  }
  const isGroup = typeof jid === 'string' && jid.endsWith('@g.us')
  if (isGroup) return [biz]
  // القنوات والبث لا تقبل عقد native_flow؛ نتركها بلا عقد.
  if (typeof jid === 'string' && (jid.endsWith('@newsletter') || jid === 'status@broadcast')) return []
  return [biz, { tag: 'bot', attrs: { biz_bot: '1' } }]
}

// يجهّز أي رسالة صادرة قبل relayMessage: يضيف bottom_sheet/messageContextInfo،
// header الافتراضي، وعقد native_flow. لا يزيل أي غلاف: الشكل الملفوف هو ما
// يعرضه واتساب فعلاً، و`messageContextInfo` الداخلي هو ما يفعّل الأزرار.
export function prepareRelayMessage(jid, message, options = {}) {
  options = options || {}
  if (!message || typeof message !== 'object') return { message, options }
  if (!findInteractiveMessage(message)) return { message, options }

  let prepared = prepareInteractiveMessage(message)
  prepared = patchInteractiveNode(prepared, (node) => {
    if (node.interactiveMessage.header) return {}
    return { interactiveMessage: { ...node.interactiveMessage, header: { hasMediaAttachment: false } } }
  })

  const buttons = findInteractiveMessage(prepared)?.interactiveMessage?.nativeFlowMessage?.buttons
  if (!Array.isArray(buttons) || !buttons.length) return { message: prepared, options }

  const existing = Array.isArray(options.additionalNodes) ? options.additionalNodes : []
  if (existing.some((node) => node?.tag === 'biz')) return { message: prepared, options }
  const nodes = nativeFlowNodes(jid)
  if (!nodes.length) return { message: prepared, options }
  return {
    message: prepared,
    options: { ...options, additionalNodes: [...nodes, ...existing] },
  }
}

// يستخرج ردّ الأزرار من رسالة واردة (يفكّ الأغلفة أولاً).
// يعيد { id, text, source } أو null. source يوضّح نوع الردّ: interactive /
// list / template / button، لتشخيص سبب عدم استجابة أي زر.
export function readInteractiveReply(message) {
  const inner = unwrapMessage(message)
  if (!inner) return null
  let id = null
  let text = ''
  let source = null
  if (inner.buttonsResponseMessage) {
    id = inner.buttonsResponseMessage.selectedButtonId
    text = inner.buttonsResponseMessage.selectedDisplayText || ''
    source = 'button'
  } else if (inner.templateButtonReplyMessage) {
    id = inner.templateButtonReplyMessage.selectedId
    text = inner.templateButtonReplyMessage.selectedDisplayText || ''
    source = 'template'
  } else if (inner.listResponseMessage) {
    id = inner.listResponseMessage.singleSelectReply?.selectedRowId
    text = inner.listResponseMessage.title || ''
    source = 'list'
  } else if (inner.interactiveResponseMessage) {
    const paramsJson = inner.interactiveResponseMessage.nativeFlowResponseMessage?.paramsJson || '{}'
    try {
      const params = JSON.parse(paramsJson)
      id = params.id || params.cmd || params.command || null
    } catch {
      id = null
    }
    text = inner.interactiveResponseMessage.body?.text || ''
    source = 'interactive'
  }
  if (!id) return null
  return { id, text, source }
}

// هل هذه الرسالة ردّ زرّ أصلاً (بغض النظر عن صلاحية معرّفه)؟ يلزم لتمييز
// «ضغط زر بمعرّف غير معروف» عن «رسالة عادية»، فنردّ بتنبيه بدل الصمت التام.
export function isButtonReply(message) {
  const inner = unwrapMessage(message)
  if (!inner) return false
  return !!(
    inner.buttonsResponseMessage ||
    inner.templateButtonReplyMessage ||
    inner.listResponseMessage ||
    inner.interactiveResponseMessage
  )
}

// يطبّع معرّف الزر إلى نصّ أمر قابل للتنفيذ.
// بعض الأزرار ترسل معرّفاً بلا بادئة (مثل `rate_5` أو `menu_ar`)، فلا يطابق
// أي بلوجن ويبدو الزر ميتاً. نضيف البادئة الافتراضية عند غيابها.
export function normalizeButtonCommand(id, prefix = '.') {
  if (typeof id !== 'string') return null
  const trimmed = id.trim()
  if (!trimmed) return null
  if (trimmed.startsWith(prefix)) return trimmed
  if (/^[a-z]+_/i.test(trimmed)) return trimmed
  return `${prefix}${trimmed}`
}

// يبني interactiveMessage موحّداً (نفس شكل menu.js العامل) صالحاً لـ
// proto.Message.InteractiveMessage.fromObject.
export function buildInteractiveContent({ body, footer, header, buttons, messageParamsJson } = {}) {
  return {
    body: { text: body ?? '' },
    footer: { text: footer ?? '' },
    header: { title: '', subtitle: '', hasMediaAttachment: false, ...(header || {}) },
    nativeFlowMessage: {
      buttons: buttons || [],
      messageParamsJson: messageParamsJson ?? '',
    },
  }
}

// يبني رسالة نصية عادية صالحة من نفس محتوى الأزرار، لتُستخدم كخطة بديلة عند
// تعذّر إرسال الأزرار. ضروري لأن Baileys لا يفهم مفاتيح مثل `interactiveButtons`
// و`title`/`subtitle`/`product`: تمريرها كما هي يُنتج محتوى فارغاً أو يرمي
// "Invalid media type"، فلا يُرسَل شيء إطلاقاً (صمت تام) — وهو أحد سببَي المشكلة.
// نُبقي النصّ والعنوان والوصف والفوتر حتى لا يفقد المستخدم المعلومة، ونُسقط
// المفاتيح التي يرفضها Baileys.
export function buildPlainFallback(content = {}) {
  const text = content.text || content.caption || ''
  const extras = [content.title, content.subtitle, content.footer]
    .filter((s) => typeof s === 'string' && s.trim())
  const parts = [text, ...extras].filter((s) => typeof s === 'string' && s.trim())
  // Keep the options visible when the interactive path is unavailable.
  const labels = buttonLabels(content.interactiveButtons || content.buttons || [])
  if (labels.length) parts.push(labels.map((label, i) => `${i + 1}. ${label}`).join('\n'))
  const out = { text: parts.join('\n\n') || '⚠️ تعذّر عرض الأزرار.' }
  if (content.mentions) out.mentions = content.mentions
  return out
}
