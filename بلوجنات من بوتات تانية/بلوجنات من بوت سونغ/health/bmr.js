import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const [kg, cm, age] = args.slice(0, 3).map(Number)
    const sex = (args[3] || '').toLowerCase()
    if (![kg, cm, age].every(Number.isFinite) || !['m', 'f', 'male', 'female'].includes(sex)) {
        return usage(m, usedPrefix, command, '<kg> <cm> <age> <m|f>')
    }
    const male = sex.startsWith('m')
    const bmr = 10 * kg + 6.25 * cm - 5 * age + (male ? 5 : -161)
    await m.reply(`🔥 *BMR (Mifflin-St Jeor)*\n• ${Math.round(bmr)} kcal/day at rest\n• Sedentary: ${Math.round(bmr * 1.2)} kcal\n• Active: ${Math.round(bmr * 1.55)} kcal\n• Very active: ${Math.round(bmr * 1.725)} kcal`)
}

handler.help = ['bmr <kg> <cm> <age> <m|f>']
handler.tags = ['tools']
handler.command = /^(bmr)$/i

export default handler
