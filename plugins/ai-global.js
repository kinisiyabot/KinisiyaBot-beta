import { processAiRequest } from '../system.js'
import { humanDelay } from '../lib/core/persona.js'

const COMMAND_PREFIX = /^[.!#/$]/

let handler = async function (m, { conn, isROwner, isOwner }) {
  if (m.fromMe || m.isBaileys) return
  if (typeof m.text !== 'string' || !m.text.trim()) return

  const chat = global.db?.data?.chats?.[m.chat]
  const botJid = conn.user?.jid || global.conn?.user?.jid
  const settings = botJid ? global.db?.data?.settings?.[botJid] : null
  // تعطيل صريح للمحادثة يتقدّم على التفعيل العام.
  const enabled = chat?.miku === false ? false : (chat?.miku === true || settings?.ai === true)
  if (!enabled) return

  const isPrivate = !m.isGroup
  const isDeveloper = isROwner || isOwner

  // الأوامر تبقى للأوامر: في المجموعة دائماً، وفي الخاص للمطور فقط.
  // غير ذلك (كلام عادي، أو أمر من غير المطور في الخاص) يذهب إلى الدردشة.
  if (COMMAND_PREFIX.test(m.text) && (!isPrivate || isDeveloper)) return

  try {
    await conn.sendPresenceUpdate?.('composing', m.chat).catch(() => {})
    const reply = await processAiRequest(m.text, m.sender, {
      name: m.pushName || '',
      isGroup: !!m.isGroup,
      isOwner: isDeveloper,
    })
    if (!reply) return

    await new Promise((resolve) => setTimeout(resolve, humanDelay(reply)))
    await conn.sendMessage(m.chat, { text: reply }, { quoted: m })
    return true
  } catch (e) {
    console.error('KINISIYA LOCAL AI ERROR:', e)
  }
}

handler.before = true
export default handler