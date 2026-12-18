import { fmt, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const monthly = Number(args[0])
    if (!Number.isFinite(monthly) || monthly <= 0) return usage(m, usedPrefix, command, '<monthlyNet>')
    await m.reply(
        `💼 *Salary breakdown*\n• Monthly: ${fmt(monthly)}\n• Yearly: ${fmt(monthly * 12)}\n• Weekly: ${fmt((monthly * 12) / 52)}\n• Daily (22 days): ${fmt(monthly / 22)}\n• Hourly (8h): ${fmt(monthly / 22 / 8)}`
    )
}

handler.help = ['salary <monthly>']
handler.tags = ['tools']
handler.command = /^(salary|wage)$/i

export default handler
