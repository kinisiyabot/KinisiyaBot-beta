import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const value = Number(args[0])
    if (!Number.isInteger(value)) return usage(m, usedPrefix, command, '<integer>')
    await m.reply(`💻 *Binary*\n${value} → \`${value.toString(2)}\`\n\n• Octal: ${value.toString(8)}\n• Hex: ${value.toString(16).toUpperCase()}`)
}

handler.help = ['binnum <integer>']
handler.tags = ['tools']
handler.command = /^(binnum|tobinary)$/i

export default handler
