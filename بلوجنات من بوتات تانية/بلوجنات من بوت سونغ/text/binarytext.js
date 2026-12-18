import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    const out = [...Buffer.from(input, 'utf8')].map((byte) => byte.toString(2).padStart(8, '0')).join(' ')
    await m.reply(`💻 *Binary*\n${out}`)
}

handler.help = ['binarytext <text>']
handler.tags = ['text']
handler.command = /^(binarytext|tobin)$/i

export default handler
