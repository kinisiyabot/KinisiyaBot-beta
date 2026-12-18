import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    await m.reply(input.toLowerCase())
}

handler.help = ['lower <text>']
handler.tags = ['text']
handler.command = /^(lower|lowercase)$/i

export default handler
