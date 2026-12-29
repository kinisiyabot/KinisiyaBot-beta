// تذييل القناة اللي كيتزاد لرسائل فتح/قفل الجروب
export function channelPromo(link = global.channel) {
  if (!link) return ''
  const name = global.namechannel || 'قناتنا'
  return `\n\n📣 *${name}*\n${link}`
}
