import { words, unique, STOPWORDS, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    const list = words(input)
    const content = list.filter((word) => !STOPWORDS.has(word))
    const longest = list.reduce((best, word) => (word.length > best.length ? word : best), '')
    await m.reply(
        `📝 *Word count*\n• Words: ${list.length}\n• Content words: ${content.length}\n• Unique: ${unique(list).length}\n• Longest: ${longest || '—'}\n• Avg length: ${(list.join('').length / (list.length || 1)).toFixed(1)}`
    )
}

handler.help = ['wordcount <text>']
handler.tags = ['text']
handler.command = /^(wordcount|wc)$/i

export default handler
