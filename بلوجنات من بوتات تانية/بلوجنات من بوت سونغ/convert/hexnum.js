import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const raw = args[0]
    if (!raw) return usage(m, usedPrefix, command, '<integer or 0x hex>')
    const value = /^0x/i.test(raw) ? parseInt(raw, 16) : Number(raw)
    if (!Number.isFinite(value)) return m.reply('❌ Not a number.')
    await m.reply(`🔢 *Hexadecimal*\n${value} → \`0x${Math.trunc(value).toString(16).toUpperCase()}\`\n\n• Binary: ${Math.trunc(value).toString(2)}\n• Octal: ${Math.trunc(value).toString(8)}`)
}

handler.help = ['hexnum <integer|0xhex>']
handler.tags = ['tools']
handler.command = /^(hexnum|tohex)$/i

export default handler
