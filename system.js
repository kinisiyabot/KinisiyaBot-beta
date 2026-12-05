// محرك كينيسيا المحلي: لا API ولا مفاتيح ولا اتصال بالشبكة.
// الشخصية والردود في lib/ai/local-engine.js، والجلسات في lib/memory.js.

import { loadMemory, saveMemory } from './lib/memory.js'
import { generateReply } from './lib/ai/local-engine.js'
import { matchesAny, toNumber } from './lib/identity.js'
import path from 'path'

const SESSIONS = await loadMemory().catch(() => new Map())

let PROTECTION_CACHE = null
let LAST_CACHE_UPDATE = 0
const CACHE_TTL = 5 * 60 * 1000

const DEFAULTS = {
  maxHistory: 14,
  sessionTimeout: 25 * 60 * 1000,
}

setInterval(() => {
  const now = Date.now()
  for (const [id, session] of SESSIONS.entries()) {
    if (now - session.lastActive > DEFAULTS.sessionTimeout) {
      SESSIONS.delete(id)
    }
  }
}, 3 * 60 * 1000)

async function loadProtectionLists() {
  const now = Date.now()
  if (PROTECTION_CACHE && (now - LAST_CACHE_UPDATE < CACHE_TTL)) {
    return PROTECTION_CACHE
  }

  let owners = []
  let elite = []

  try {
    const configPath = path.resolve('./config.js')
    const configData = await import(`file://${configPath}`)
    const rawOwner = configData.default?.owner || global.owner || []
    owners = Array.isArray(rawOwner) ? rawOwner : [rawOwner]
  } catch (err) {
    console.error('Error loading config.js:', err.message)
  }

  try {
    const elitePath = path.resolve('./lib/n5bah/elite.js')
    const eliteData = await import(`file://${elitePath}`)
    const rawElite = eliteData.eliteNumbers || eliteData.default || eliteData.elite || []
    elite = Array.isArray(rawElite) ? rawElite : [rawElite]
  } catch (err) {
    console.error('Error loading elite.js:', err.message)
  }

  PROTECTION_CACHE = { owners, elite }
  LAST_CACHE_UPDATE = now
  return PROTECTION_CACHE
}

function getSession(jid) {
  if (!SESSIONS.has(jid)) {
    SESSIONS.set(jid, {
      history: [],
      mode: 'default',
      lastActive: Date.now(),
      mood: { tone: 'neutral', energy: 60, trust: 50 },
      language: 'ar'
    })
  }
  const session = SESSIONS.get(jid)
  session.lastActive = Date.now()
  return session
}

function cleanText(input) {
  if (typeof input !== 'string') return ''
  return input
    .replace(/[\u0002-\u0009\u000B-\u001F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export async function isProtectedUser(jid) {
  if (!toNumber(jid)) return false
  const { owners, elite } = await loadProtectionLists()
  return matchesAny(jid, owners) || matchesAny(jid, elite)
}

export async function processAiRequest(prompt, senderJid, extraOptions = {}) {
  try {
    const text = cleanText(prompt)
    const session = getSession(senderJid)
    if (extraOptions.mode) session.mode = extraOptions.mode
    session.mood = { tone: 'neutral', energy: 60, trust: 50, ...(session.mood || {}) }
    session.language = session.language || 'ar'

    if (!text && !extraOptions.image) return null

    // لا يوجد نموذج رؤية محلي: نعتذر بلطف بدل إرسال الصورة إلى API.
    if (extraOptions.image) {
      const reply = 'ما نقدرش نشوف الصور دابا، وصفها ليا بالكلام وأنا نجاوبك.'
      session.history.push({ role: 'user', content: '[صورة]' })
      session.history.push({ role: 'assistant', content: reply })
      if (session.history.length > DEFAULTS.maxHistory) {
        session.history = session.history.slice(-DEFAULTS.maxHistory)
      }
      await saveMemory(SESSIONS).catch(() => {})
      return reply
    }

    const result = generateReply(text, {
      chatId: senderJid,
      userName: extraOptions.name || extraOptions.userName || '',
      isGroup: !!extraOptions.isGroup,
      isOwner: !!extraOptions.isOwner,
    })

    const reply = result.text
    session.history.push({ role: 'user', content: text })
    session.history.push({ role: 'assistant', content: reply })
    if (session.history.length > DEFAULTS.maxHistory) {
      session.history = session.history.slice(-DEFAULTS.maxHistory)
    }
    session.mood = { ...session.mood, tone: result.mood || 'neutral' }
    session.lastIntent = result.intent

    await saveMemory(SESSIONS).catch(() => {})
    return reply
  } catch (err) {
    console.error('KINISIYA Engine Error:', err)
    return 'حدث خطأ بسيط، عاود جرب من بعد.'
  }
}

export function resetSession(senderJid) {
  if (SESSIONS.has(senderJid)) {
    SESSIONS.delete(senderJid)
    return true
  }
  return false
}

export function setSessionMode(senderJid, mode) {
  const session = getSession(senderJid)
  session.mode = mode
  return session.mode
}

export function getSessionStats(senderJid) {
  if (!SESSIONS.has(senderJid)) return null
  const session = SESSIONS.get(senderJid)
  return {
    historyCount: session.history.length,
    mode: session.mode,
    lastActive: new Date(session.lastActive).toISOString()
  }
}

export default async function system(prompt, options = {}) {
  const sender = options.sender || 'global_user'
  return await processAiRequest(prompt, sender, options)
}
