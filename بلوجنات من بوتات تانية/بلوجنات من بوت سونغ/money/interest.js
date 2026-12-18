import { fmt, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const [principal, rate, years, perYear] = args.map(Number)
    if (![principal, rate, years].every(Number.isFinite) || principal <= 0 || years <= 0) {
        return usage(m, usedPrefix, command, '<principal> <rate%> <years> [compoundsPerYear]')
    }
    const n = Number.isFinite(perYear) && perYear > 0 ? perYear : 1
    const amount = principal * Math.pow(1 + rate / 100 / n, n * years)
    const simple = principal * (1 + (rate / 100) * years)
    await m.reply(`💹 *Interest*\n• Simple: ${fmt(simple)}\n• Compound (${n}×/year): *${fmt(amount)}*\n• Earned: ${fmt(amount - principal)}`)
}

handler.help = ['interest <principal> <rate%> <years> [n]']
handler.tags = ['tools']
handler.command = /^(interest|compound)$/i

export default handler
