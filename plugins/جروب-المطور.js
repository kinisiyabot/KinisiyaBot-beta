import { isElite, extractPureNumber } from '../lib/n5bah/elite.js'
import { listBotGroups, formatGroupList, resolveGroup } from '../lib/dev-groups.js'
import { dispatchToChat } from '../lib/dev-dispatch.js'

const HAS_PREFIX = /^[.!#/\\]/

let handler = async (m, { conn, args, text }) => {
  if (!isElite(extractPureNumber(m.sender))) return m.reply('⛔ هذا الأمر للمطورين فقط.')

  const rest = String(text || args.join(' ') || '').trim()
  const groups = await listBotGroups(conn)

  if (!rest) return m.reply(formatGroupList(groups))

  // أول كلمة تبدأ ببادئة أمر = بداية الأمر المطلوب تنفيذه
  const tokens = rest.split(/\s+/)
  const commandAt = tokens.findIndex((token) => HAS_PREFIX.test(token))
  let targetText = rest
  let command = ''

  if (commandAt > 0) {
    targetText = tokens.slice(0, commandAt).join(' ')
    command = tokens.slice(commandAt).join(' ')
  } else if (commandAt === 0) {
    return m.reply('📛 حدد الجروب: .جروب <الرقم> <الأمر>')
  } else if (/^\d+$/.test(tokens[0]) && tokens.length > 1) {
    targetText = tokens[0]
    command = tokens.slice(1).join(' ')
  }

  const group = resolveGroup(groups, targetText)
  if (!group) {
    return m.reply(`❌ ما لقيت جروب بالرقم/الاسم: ${targetText}\nاكتب .جروب باش تشوف اللستة.`)
  }

  if (!command) return m.reply(`📌 ${group.subject}\n${group.jid}`)

  if (/^[.!#/\\]?جروب/.test(command)) {
    return m.reply('📛 ما يمكنش نرسل أمر جروب من داخل أمر جروب.')
  }

  const sent = command.startsWith('.') ? command : `.${command}`
  await dispatchToChat({ conn, chatJid: group.jid, text: sent, senderJid: m.sender })
  return m.reply(`✅ تنفّذ الأمر في «${group.subject}»:\n${sent}`)
}

handler.help = ['جروب (في الخاص)']
handler.tags = ['owner']
handler.command = /^(جروب|جروبات)$/i
handler.private = true

export default handler
