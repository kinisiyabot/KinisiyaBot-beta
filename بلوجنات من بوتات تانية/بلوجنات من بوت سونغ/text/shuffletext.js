import { shuffle, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    await m.reply(`🔀 *Shuffled*\n${shuffle(input.split(/\s+/)).join(' ')}`)
}

handler.help = ['shuffletext <text>']
handler.tags = ['text']
handler.command = /^(shuffletext|mixwords)$/i

export default handler
