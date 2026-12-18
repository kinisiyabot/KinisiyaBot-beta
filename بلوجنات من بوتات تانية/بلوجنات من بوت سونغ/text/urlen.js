import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    await m.reply(`🔗 *URL encoded*\n${encodeURIComponent(input)}`)
}

handler.help = ['urlen <text>']
handler.tags = ['text']
handler.command = /^(urlen|urlencode)$/i

export default handler
