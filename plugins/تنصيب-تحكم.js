import { isElite, extractPureNumber } from '../lib/n5bah/elite.js'

let handler = async (m, { command }) => {
  if (!isElite(extractPureNumber(m.sender))) return m.reply('⛔ هذا الأمر للمطورين فقط.')
  if (!m.isGroup) return m.reply('📛 أوامر التنصيب تُستعمل داخل الجروب فقط.')

  const chats = global.db.data.chats
  const chat = chats[m.chat] || (chats[m.chat] = {})

  if (/تشغيل|تفعيل/i.test(command)) {
    chat.installed = true
    return m.reply('✅ تم تفعيل التنصيب في هذا الجروب.\nالبوت صار يشتغل هنا.')
  }

  if (/ايقاف|إيقاف|تعطيل/i.test(command)) {
    chat.installed = false
    return m.reply('⛔ تم إيقاف التنصيب في هذا الجروب.\nالبوت راح يسكت هنا حتى يفعّله المطور.')
  }

  return m.reply(
    chat.installed === false
      ? '📋 حالة التنصيب: موقوف ⛔\nللتشغيل: .تنصيب-تشغيل'
      : '📋 حالة التنصيب: مفعّل ✅\nللإيقاف: .تنصيب-ايقاف',
  )
}

handler.help = ['تنصيب-تشغيل', 'تنصيب-ايقاف', 'حالة-التنصيب']
handler.tags = ['owner']
handler.command = /^(تنصيب-تشغيل|تنصيب-ايقاف|تنصيب-إيقاف|تنصيب-تعطيل|حالة-التنصيب)$/i

export default handler
