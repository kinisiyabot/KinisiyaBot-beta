// تفعيل/تعطيل الذكاء الاصطناعي المحلي. المطور فقط.
// .ai on / .ai off         → هذه المحادثة فقط
// .ai global on / .ai global off → كل المحادثات (بما فيها الخاص)
// .ai status               → عرض الحالة

const ON = /^(on|1|true|تشغيل|فعل|تفعيل|نعم)$/i
const OFF = /^(off|0|false|ايقاف|إيقاف|تعطيل|لا)$/i

let handler = async (m, { conn, args, usedPrefix, command, chat }) => {
  const settings = global.db?.data?.settings?.[conn.user?.jid] || {}
  const scope = String(args[0] || '').toLowerCase() === 'global' ? 'global' : 'chat'
  const action = scope === 'global' ? String(args[1] || '').toLowerCase() : String(args[0] || '').toLowerCase()

  if (action === 'status' || action === 'حالة') {
    return m.reply(
      `🧠 *الذكاء الاصطناعي المحلي*\n` +
      `• هذه المحادثة: ${chat?.miku === true ? '✅ مفعل' : chat?.miku === false ? '❌ معطل' : '⚪ افتراضي'}\n` +
      `• كل المحادثات: ${settings.ai === true ? '✅ مفعل' : '❌ معطل'}\n` +
      `• الاستخدام: ${usedPrefix}${command} on|off|global on|global off|status`
    )
  }

  if (!ON.test(action) && !OFF.test(action)) {
    return m.reply(`الاستخدام: ${usedPrefix}${command} on|off|global on|global off|status`)
  }

  const value = ON.test(action)
  if (scope === 'global') {
    if (!global.db.data.settings[conn.user?.jid]) global.db.data.settings[conn.user?.jid] = {}
    global.db.data.settings[conn.user.jid].ai = value
    return m.reply(value ? '✅ تم تفعيل الذكاء الاصطناعي في كل المحادثات.' : '❌ تم تعطيل الذكاء الاصطناعي في كل المحادثات.')
  }

  chat.miku = value
  return m.reply(value ? '✅ تم تفعيل الذكاء الاصطناعي في هذه المحادثة.' : '❌ تم تعطيل الذكاء الاصطناعي في هذه المحادثة.')
}

handler.command = ['ai', 'ذكاء']
handler.rowner = true
handler.tags = ['ai']
handler.help = ['ai on|off|global on|global off|status']

export default handler
