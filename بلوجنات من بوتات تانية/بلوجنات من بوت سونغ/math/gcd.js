import { usage } from '../lib/kit.js'

export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))

const handler = async (m, { args, usedPrefix, command }) => {
    const numbers = args.map(Number).filter(Number.isFinite)
    if (numbers.length < 2) return usage(m, usedPrefix, command, '<a> <b> [c…]')
    const result = numbers.reduce((acc, n) => gcd(acc, n))
    await m.reply(`🔗 *GCD*\ngcd(${numbers.join(', ')}) = *${result}*`)
}

handler.help = ['gcd <a> <b>']
handler.tags = ['tools']
handler.command = /^(gcd)$/i

export default handler
