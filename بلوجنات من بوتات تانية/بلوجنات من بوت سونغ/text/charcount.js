import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    const lines = input.split(/\r?\n/).length
    const sentences = (input.match(/[.!?]+/g) || []).length
    await m.reply(
        `🔤 *Character count*\n• With spaces: ${input.length}\n• Without spaces: ${input.replace(/\s/g, '').length}\n• Letters: ${(input.match(/\p{L}/gu) || []).length}\n• Digits: ${(input.match(/\d/g) || []).length}\n• Lines: ${lines}\n• Sentences: ${sentences}\n• WhatsApp limit (65k): ${((input.length / 65536) * 100).toFixed(1)}%`
    )
}

handler.help = ['charcount <text>']
handler.tags = ['text']
handler.command = /^(charcount|cc)$/i

export default handler
