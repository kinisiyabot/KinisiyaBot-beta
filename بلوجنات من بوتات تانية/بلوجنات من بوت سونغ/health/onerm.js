import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const [weight, reps] = args.map(Number)
    if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight <= 0 || reps <= 0 || reps > 30) {
        return usage(m, usedPrefix, command, '<weightKg> <reps>')
    }
    const epley = weight * (1 + reps / 30)
    const brzycki = weight / (1.0278 - 0.0278 * reps)
    await m.reply(`🏋️ *One-rep max*\n• Epley: *${epley.toFixed(1)} kg*\n• Brzycki: *${brzycki.toFixed(1)} kg*\n\nTraining sets: 80% → ${(epley * 0.8).toFixed(1)} kg, 70% → ${(epley * 0.7).toFixed(1)} kg`)
}

handler.help = ['onerm <weight> <reps>']
handler.tags = ['tools']
handler.command = /^(onerm|1rm)$/i

export default handler
