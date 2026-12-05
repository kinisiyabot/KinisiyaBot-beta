import { ctaUrl, quickReply, sendButtons } from '../lib/buttons.js'

const CHANNEL = 'https://whatsapp.com/channel/0029Vb80wch30LKFioKenc2V'

let handler = async (m, { conn }) => {
  // المعرّفات هنا أوامر مسجّلة فعلاً (`.قسم_ai`، `.تنصيب`). المعرّفات السابقة
  // (`quick_test`, `quick_img`) لم تكن أوامر، فكانت الأزرار تُرسل ولا تفعل شيئاً.
  await sendButtons(conn, m.chat, {
    text: '📜 هذا مثال على رسالة تفاعلية!',
    footer: 'أوامر 🐍',
    buttons: [
      quickReply('الذكاء الاصطناعي 🤖', '.قسم_ai'),
      quickReply('التنصيب ⚙️', '.تنصيب'),
      ctaUrl('القناة 📢', CHANNEL),
    ],
    quoted: m,
  })
}

handler.command = ['test', 'تست']
handler.tags = ['test']

export default handler
