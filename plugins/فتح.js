import { channelPromo } from '../lib/channel-promo.js'

let handler = async (m, { conn, isAdmin, isOwner, isROwner }) => {
  if (!isAdmin && !isOwner && !isROwner) return m.reply('⛔ هذا الأمر للمشرفين فقط.')

  try {
    await conn.groupSettingUpdate(m.chat, 'not_announcement')
    await m.reply(`🔓 تم فتح الجروب — الجميع يقدر يكتب.${channelPromo()}`)
  } catch (e) {
    console.error('فتح:', e?.message || e)
    await m.reply('⚠️ ما قدرتش نفتح الجروب. تأكد أنني مشرف هنا.')
  }
}

handler.help = ['فتح']
handler.tags = ['group']
handler.command = /^(فتح)$/i
handler.group = true
handler.botAdmin = true

export default handler
