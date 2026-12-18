import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const [kg, cm] = args.map(Number)
    if (!Number.isFinite(kg) || !Number.isFinite(cm) || kg <= 0 || cm <= 0) return usage(m, usedPrefix, command, '<weightKg> <heightCm>')
    const height = cm / 100
    const bmi = kg / (height * height)
    const category = bmi < 18.5 ? 'underweight' : bmi < 25 ? 'healthy' : bmi < 30 ? 'overweight' : 'obese'
    const idealMin = 18.5 * height * height
    const idealMax = 24.9 * height * height
    await m.reply(
        `⚖️ *BMI*\n• BMI: *${bmi.toFixed(1)}*\n• Category: ${category}\n• Healthy weight for ${cm} cm: ${idealMin.toFixed(1)}–${idealMax.toFixed(1)} kg`
    )
}

handler.help = ['bmi <kg> <cm>']
handler.tags = ['tools']
handler.command = /^(bmi)$/i

export default handler
