import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    await m.reply(input.toUpperCase())
}

handler.help = ['upper <text>']
handler.tags = ['text']
handler.command = /^(upper|uppercase)$/i

export default handler
