import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    try {
        await m.reply(`🔗 *URL decoded*\n${decodeURIComponent(input)}`)
    } catch {
        await m.reply('❌ That is not valid URL encoding.')
    }
}

handler.help = ['urldec <text>']
handler.tags = ['text']
handler.command = /^(urldec|urldecode)$/i

export default handler
