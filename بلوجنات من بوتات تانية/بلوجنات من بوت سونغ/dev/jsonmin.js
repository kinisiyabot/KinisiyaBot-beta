import { code, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<json>')
    try {
        const compact = JSON.stringify(JSON.parse(input))
        await m.reply(`${code(compact)}\n\n• ${input.length} → ${compact.length} chars`)
    } catch (error) {
        await m.reply(`❌ Invalid JSON: ${error.message}`)
    }
}

handler.help = ['jsonmin <json>']
handler.tags = ['tools']
handler.command = /^(jsonmin|jsoncompact)$/i

export default handler
