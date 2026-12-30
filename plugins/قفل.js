import { channelPromo } from '../lib/channel-promo.js'

let handler = async (m, { conn, isAdmin, isOwner, isROwner }) => {
  if (!isAdmin && !isOwner && !isROwner) return m.reply('⛔ هذا الأمر للمشرفين فقط.')

  try {
    await conn.groupSettingUpdate(m.chat, 'announcement')
    await m.reply(`🔒 تم قفل الجروب — غير المشرفين ما يقدروش يكتبو.${channelPromo()}`)
  } catch (e) {
    console.error('قفل:', e?.message || e)
    await m.reply('⚠️ ما قدرتش نقفل الجروب. تأكد أنني مشرف هنا.')
  }
}

handler.help = ['قفل']
handler.tags = ['group']
handler.command = /^(قفل)$/i
handler.group = true
handler.botAdmin = true

export default handler
