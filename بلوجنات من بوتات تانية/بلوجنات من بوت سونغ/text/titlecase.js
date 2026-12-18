import { usage } from '../lib/kit.js'

const SMALL = new Set(['a', 'an', 'the', 'and', 'or', 'but', 'of', 'in', 'on', 'at', 'to', 'for', 'by', 'with'])

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    const titled = input
        .toLowerCase()
        .split(/\s+/)
        .map((word, index, all) =>
            SMALL.has(word) && index !== 0 && index !== all.length - 1 ? word : word.charAt(0).toUpperCase() + word.slice(1)
        )
        .join(' ')
    await m.reply(`📰 *Title Case*\n${titled}`)
}

handler.help = ['titlecase <text>']
handler.tags = ['text']
handler.command = /^(titlecase|title)$/i

export default handler
