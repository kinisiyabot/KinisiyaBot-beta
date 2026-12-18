import { fmt, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const price = Number(args[0])
    const percent = Number(args[1])
    if (!Number.isFinite(price) || !Number.isFinite(percent) || percent < 0 || percent > 100) {
        return usage(m, usedPrefix, command, '<price> <discount%>')
    }
    const saving = (price * percent) / 100
    await m.reply(`🏷 *Discount ${percent}%*\n• Original: ${fmt(price)}\n• You save: ${fmt(saving)}\n• Final price: *${fmt(price - saving)}*`)
}

handler.help = ['discount <price> <percent>']
handler.tags = ['tools']
handler.command = /^(discount|sale)$/i

export default handler
