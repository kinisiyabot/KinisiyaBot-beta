import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    const reversed = input
        .split(/\r?\n/)
        .map((line) => [...line].reverse().join(''))
        .join('\n')
    await m.reply(`🔁 *Reversed*\n${reversed}`)
}

handler.help = ['reverse <text>']
handler.tags = ['text']
handler.command = /^(reverse|revtext)$/i

export default handler
