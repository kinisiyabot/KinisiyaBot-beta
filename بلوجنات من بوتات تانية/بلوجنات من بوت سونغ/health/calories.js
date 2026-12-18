import { usage } from '../lib/kit.js'

const MET = {
    walking: 3.5, running: 9.8, cycling: 7.5, swimming: 8, gym: 6, yoga: 2.5,
    football: 7, basketball: 8, dancing: 5, hiking: 6.5, rope: 12.3,
}

const handler = async (m, { args, usedPrefix, command }) => {
    const activity = (args[0] || '').toLowerCase()
    const minutes = Number(args[1])
    const kg = Number(args[2]) || 70
    if (!MET[activity] || !Number.isFinite(minutes) || minutes <= 0) {
        return usage(m, usedPrefix, command, `<${Object.keys(MET).join('|')}> <minutes> [kg]`)
    }
    const burned = (MET[activity] * 3.5 * kg) / 200 * minutes
    await m.reply(`🏃 *Calories burned*\n• Activity: ${activity}\n• ${minutes} min at ${kg} kg\n• ≈ *${Math.round(burned)} kcal*`)
}

handler.help = ['calories <activity> <minutes> [kg]']
handler.tags = ['tools']
handler.command = /^(calories|burn)$/i

export default handler
