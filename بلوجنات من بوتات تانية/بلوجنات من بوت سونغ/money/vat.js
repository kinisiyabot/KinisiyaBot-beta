import { fmt, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const [amount, rate] = args.map(Number)
    if (!Number.isFinite(amount) || !Number.isFinite(rate)) return usage(m, usedPrefix, command, '<amount> <vat%>')
    const vat = (amount * rate) / 100
    await m.reply(`🧾 *VAT ${rate}%*\n• Net: ${fmt(amount)}\n• VAT: ${fmt(vat)}\n• Gross: *${fmt(amount + vat)}*\n\n• From gross: ${fmt(amount / (1 + rate / 100))} net`)
}

handler.help = ['vat <amount> <rate%>']
handler.tags = ['tools']
handler.command = /^(vat|tax)$/i

export default handler
