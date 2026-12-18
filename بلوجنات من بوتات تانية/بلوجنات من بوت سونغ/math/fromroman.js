import { usage } from '../lib/kit.js'

const VALUES = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }

export const fromRoman = (text) => {
    const symbols = String(text).toUpperCase().split('')
    let total = 0
    for (let i = 0; i < symbols.length; i++) {
        const current = VALUES[symbols[i]]
        const next = VALUES[symbols[i + 1]] || 0
        if (!current) return NaN
        total += current < next ? -current : current
    }
    return total
}

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim()
    if (!input) return usage(m, usedPrefix, command, '<roman numeral>')
    const value = fromRoman(input)
    if (Number.isNaN(value)) return m.reply('❌ Not a valid Roman numeral.')
    await m.reply(`🏛 *Roman*\n${input.toUpperCase()} = *${value}*`)
}

handler.help = ['fromroman <numeral>']
handler.tags = ['tools']
handler.command = /^(fromroman|unroman)$/i

export default handler
