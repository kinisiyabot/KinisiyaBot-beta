import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const value = Number(args[0])
    if (!Number.isInteger(value)) return usage(m, usedPrefix, command, '<integer>')
    await m.reply(`🔢 *Octal*\n${value} → \`${value.toString(8)}\``)
}

handler.help = ['octnum <integer>']
handler.tags = ['tools']
handler.command = /^(octnum|tooctal)$/i

export default handler
