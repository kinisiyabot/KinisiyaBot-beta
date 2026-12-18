import { fmt, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const bill = Number(args[0])
    const percent = Number(args[1]) || 10
    const people = Number(args[2]) || 1
    if (!Number.isFinite(bill) || bill <= 0) return usage(m, usedPrefix, command, '<bill> [tip%] [people]')
    const tip = (bill * percent) / 100
    const total = bill + tip
    await m.reply(`🍽 *Tip calculator*\n• Bill: ${fmt(bill)}\n• Tip (${percent}%): ${fmt(tip)}\n• Total: *${fmt(total)}*\n• Per person (${people}): ${fmt(total / people)}`)
}

handler.help = ['tip <bill> [percent] [people]']
handler.tags = ['tools']
handler.command = /^(tip|gratuity)$/i

export default handler
