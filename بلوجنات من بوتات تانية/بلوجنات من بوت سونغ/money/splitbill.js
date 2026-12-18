import { fmt, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const amount = Number(args[0])
    const people = Number(args[1]) || 2
    if (!Number.isFinite(amount) || amount <= 0 || people < 1) return usage(m, usedPrefix, command, '<amount> <people>')
    const share = amount / people
    await m.reply(`👥 *Split bill*\n• Total: ${fmt(amount)}\n• People: ${people}\n• Each pays: *${fmt(share)}*`)
}

handler.help = ['splitbill <amount> <people>']
handler.tags = ['tools']
handler.command = /^(splitbill|split)$/i

export default handler
