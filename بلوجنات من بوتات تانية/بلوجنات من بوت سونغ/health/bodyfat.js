import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const [waist, neck, height, hip] = args.map(Number)
    const sex = (args[4] || '').toLowerCase()
    if (![waist, neck, height].every((n) => Number.isFinite(n) && n > 0) || !['m', 'f'].includes(sex)) {
        return usage(m, usedPrefix, command, '<waistCm> <neckCm> <heightCm> <m|f> [hipCm]')
    }
    let bodyFat
    if (sex === 'm') {
        bodyFat = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(height)) - 450
    } else {
        if (!Number.isFinite(hip)) return usage(m, usedPrefix, command, '<waistCm> <neckCm> <heightCm> f <hipCm>')
        bodyFat = 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.221 * Math.log10(height)) - 450
    }
    await m.reply(`📏 *Body fat (US Navy)*\n• ${bodyFat.toFixed(1)}%\n\nMeasure at the narrowest waist, widest hips, and below the larynx.`)
}

handler.help = ['bodyfat <waist> <neck> <height> <m|f> [hip]']
handler.tags = ['tools']
handler.command = /^(bodyfat|fat)$/i

export default handler
