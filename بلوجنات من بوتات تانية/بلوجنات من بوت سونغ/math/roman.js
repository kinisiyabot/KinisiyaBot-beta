import { usage } from '../lib/kit.js'

const TABLE = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
]

export const toRoman = (value) => {
    let rest = Math.trunc(value)
    let output = ''
    for (const [amount, symbol] of TABLE) {
        while (rest >= amount) {
            output += symbol
            rest -= amount
        }
    }
    return output
}

const handler = async (m, { args, usedPrefix, command }) => {
    const value = Number(args[0])
    if (!Number.isInteger(value) || value < 1 || value > 3999) return usage(m, usedPrefix, command, '<1-3999>')
    await m.reply(`🏛 *Roman*\n${value} = *${toRoman(value)}*`)
}

handler.help = ['roman <number>']
handler.tags = ['tools']
handler.command = /^(roman|toroman)$/i

export default handler
