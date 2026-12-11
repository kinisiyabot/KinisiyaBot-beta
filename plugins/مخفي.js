import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
let handler = async (m, { conn, text, participants }) => {
    if (!m.isGroup) return m.reply('⚠️ هذا الأمر يشتغل فقط داخل مجموعة.')
    const users = (participants || []).map(u => u.id).filter(Boolean)
    const body = (text || '').trim() || m.quoted?.text || '👋'
    await conn.sendMessage(m.chat, { text: body, mentions: users }, { quoted: m })
}
handler.help = ['hidetag']
handler.tags = ['group']
handler.command = /^(hidetag|notificar|مخفي)$/i
handler.group = true
handler.admin = true
export default handler
