import { usage } from '../lib/kit.js'

const LEVELS = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, athlete: 1.9 }

const handler = async (m, { args, usedPrefix, command }) => {
    const [kg, cm, age] = args.slice(0, 3).map(Number)
    const sex = (args[3] || '').toLowerCase()
    const level = (args[4] || 'moderate').toLowerCase()
    if (![kg, cm, age].every(Number.isFinite) || !['m', 'f'].includes(sex) || !LEVELS[level]) {
        return usage(m, usedPrefix, command, `<kg> <cm> <age> <m|f> <${Object.keys(LEVELS).join('|')}>`)
    }
    const bmr = 10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161)
    const tdee = bmr * LEVELS[level]
    await m.reply(`🔥 *TDEE (${level})*\n• Maintain: *${Math.round(tdee)} kcal/day*\n• Cut (−20%): ${Math.round(tdee * 0.8)} kcal\n• Bulk (+15%): ${Math.round(tdee * 1.15)} kcal`)
}

handler.help = ['tdee <kg> <cm> <age> <m|f> [level]']
handler.tags = ['tools']
handler.command = /^(tdee)$/i

export default handler
