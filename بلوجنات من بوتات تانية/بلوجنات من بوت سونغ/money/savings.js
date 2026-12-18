import { fmt, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const monthly = Number(args[0])
    const rate = Number(args[1]) || 0
    const years = Number(args[2]) || 10
    if (!Number.isFinite(monthly) || monthly <= 0 || years <= 0) return usage(m, usedPrefix, command, '<monthly> [rate%] [years]')
    const months = Math.round(years * 12)
    const r = rate / 100 / 12
    const future = r === 0 ? monthly * months : monthly * ((Math.pow(1 + r, months) - 1) / r)
    const contributed = monthly * months
    await m.reply(`💰 *Savings plan*\n• ${fmt(monthly)} / month for ${years} years\n• Contributed: ${fmt(contributed)}\n• With ${rate}%: *${fmt(future)}*\n• Growth: ${fmt(future - contributed)}`)
}

handler.help = ['savings <monthly> [rate%] [years]']
handler.tags = ['tools']
handler.command = /^(savings|saveplan)$/i

export default handler
