import { usage } from '../lib/kit.js'

export const rot13 = (text) =>
    String(text).replace(/[a-z]/gi, (char) => {
        const base = char <= 'Z' ? 65 : 97
        return String.fromCharCode(((char.charCodeAt(0) - base + 13) % 26) + base)
    })

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    await m.reply(`🔄 *ROT13*\n${rot13(input)}`)
}

handler.help = ['rot13 <text>']
handler.tags = ['text']
handler.command = /^(rot13)$/i

export default handler
