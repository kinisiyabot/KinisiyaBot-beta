import { fmt, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const [principal, annual, months] = args.map(Number)
    if (![principal, annual, months].every(Number.isFinite) || principal <= 0 || months <= 0) {
        return usage(m, usedPrefix, command, '<principal> <annualRate%> <months>')
    }
    const rate = annual / 100 / 12
    const payment = rate === 0 ? principal / months : (principal * rate) / (1 - Math.pow(1 + rate, -months))
    const total = payment * months
    await m.reply(
        `🏦 *Loan*\n• Principal: ${fmt(principal)}\n• Rate: ${annual}% / year\n• Term: ${months} months\n• Monthly: *${fmt(payment)}*\n• Total paid: ${fmt(total)}\n• Interest: ${fmt(total - principal)}`
    )
}

handler.help = ['loan <principal> <rate%> <months>']
handler.tags = ['tools']
handler.command = /^(loan|mortgage)$/i

export default handler
