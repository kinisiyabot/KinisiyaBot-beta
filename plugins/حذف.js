let handler = async (m, { conn, isAdmin, isOwner, isROwner }) => {
  if (!isAdmin && !isOwner && !isROwner) return m.reply('⛔ هذا الأمر للمشرفين فقط.')

  const quoted = m.quoted
  if (!quoted?.id) return m.reply('🗑️ رُد على الرسالة اللي تبي تحذفها واكتب .حذف')

  try {
    await conn.sendMessage(m.chat, {
      delete: {
        remoteJid: m.chat,
        id: quoted.id,
        fromMe: Boolean(quoted.fromMe),
        participant: quoted.sender,
      },
    })
  } catch (e) {
    console.error('حذف:', e?.message || e)
    await m.reply('⚠️ ما قدرتش نحذف الرسالة. تأكد أنني مشرف وأن الرسالة موجودة.')
  }
}

handler.help = ['حذف (بالرد على رسالة)']
handler.tags = ['group']
handler.command = /^(حذف|حدف)$/i
handler.group = true
handler.botAdmin = true

export default handler
