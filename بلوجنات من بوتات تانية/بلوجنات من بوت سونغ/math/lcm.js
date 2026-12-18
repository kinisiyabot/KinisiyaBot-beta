import { usage } from '../lib/kit.js'

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))

const handler = async (m, { args, usedPrefix, command }) => {
    const numbers = args.map(Number).filter((n) => Number.isFinite(n) && n !== 0)
    if (numbers.length < 2) return usage(m, usedPrefix, command, '<a> <b> [c…]')
    const result = numbers.reduce((acc, n) => Math.abs(acc * n) / gcd(acc, n))
    await m.reply(`🔗 *LCM*\nlcm(${numbers.join(', ')}) = *${result}*`)
}

handler.help = ['lcm <a> <b>']
handler.tags = ['tools']
handler.command = /^(lcm)$/i

export default handler
