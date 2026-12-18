import { usage } from '../lib/kit.js'

export const caesar = (text, shift = 3) =>
    String(text).replace(/[a-z]/gi, (char) => {
        const base = char <= 'Z' ? 65 : 97
        return String.fromCharCode((((char.charCodeAt(0) - base + shift) % 26) + 26) % 26 + base)
    })

const handler = async (m, { args, usedPrefix, command }) => {
    const shift = Number(args[0])
    const input = args.slice(Number.isFinite(shift) ? 1 : 0).join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '[shift] <text>')
    const amount = Number.isFinite(shift) ? shift : 3
    await m.reply(`🔐 *Caesar shift ${amount}*\n${caesar(input, amount)}`)
}

handler.help = ['caesar [shift] <text>']
handler.tags = ['text']
handler.command = /^(caesar)$/i

export default handler
