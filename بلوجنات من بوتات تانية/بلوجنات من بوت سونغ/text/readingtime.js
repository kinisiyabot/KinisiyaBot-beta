import { words, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    const count = words(input).length
    const read = Math.max(1, Math.round(count / 200))
    const speak = Math.max(1, Math.round(count / 130))
    await m.reply(`⏱ *Reading time*\n• Words: ${count}\n• Reading: ~${read} min\n• Speaking: ~${speak} min`)
}

handler.help = ['readingtime <text>']
handler.tags = ['text']
handler.command = /^(readingtime|rt)$/i

export default handler
