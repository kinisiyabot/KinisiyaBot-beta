import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const kg = Number(args[0])
    const minutes = Number(args[1]) || 0
    if (!Number.isFinite(kg) || kg <= 0) return usage(m, usedPrefix, command, '<weightKg> [exerciseMinutes]')
    const base = kg * 0.033
    const extra = (minutes / 30) * 0.35
    const total = base + extra
    await m.reply(`💧 *Water intake*\n• Base: ${base.toFixed(2)} L\n• Exercise (+${minutes} min): ${extra.toFixed(2)} L\n• Total: *${total.toFixed(2)} L* (~${Math.round(total * 4)} glasses)`)
}

handler.help = ['water <kg> [minutes]']
handler.tags = ['tools']
handler.command = /^(water|hydration)$/i

export default handler
