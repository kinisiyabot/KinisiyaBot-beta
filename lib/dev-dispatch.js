// إعادة إرسال أمر كتبو المطور فالخاص كأنو توصل من داخل الجروب المستهدف
const { proto, generateWAMessage } = await import('@whiskeysockets/baileys')

export async function dispatchToChat({ conn, chatJid, text, senderJid }) {
  const generated = await generateWAMessage(chatJid, { text }, { userJid: senderJid })

  generated.key.remoteJid = chatJid
  generated.key.fromMe = false
  generated.key.participant = senderJid
  generated.key.id = `DEVCMD${Date.now()}${Math.random().toString(36).slice(2, 6)}`
  generated.messageTimestamp = Math.floor(Date.now() / 1000)
  generated.pushName = 'developer'

  const message = proto.WebMessageInfo.fromObject(generated)
  message.conn = conn
  conn.ev.emit('messages.upsert', { messages: [message], type: 'append' })
  return message.key.id
}
