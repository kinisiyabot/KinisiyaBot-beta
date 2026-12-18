import { fmt, usage } from '../lib/kit.js'

const NISAB_GOLD_GRAMS = 85
const GOLD_PRICE_PER_GRAM = Number(process.env.GOLD_PRICE_PER_GRAM) || 70

const handler = async (m, { args, usedPrefix, command }) => {
    const wealth = Number(args[0])
    if (!Number.isFinite(wealth) || wealth <= 0) return usage(m, usedPrefix, command, '<savingsAmount>')
    const nisab = NISAB_GOLD_GRAMS * GOLD_PRICE_PER_GRAM
    const due = wealth >= nisab ? wealth * 0.025 : 0
    await m.reply(
        `🕌 *Zakat (2.5%)*\n• Wealth: ${fmt(wealth)}\n• Nisab (85g gold): ${fmt(nisab)}\n• Due: *${fmt(due)}*\n\n${due ? 'You meet the nisab.' : 'Below nisab: no zakat due.'}\nSet GOLD_PRICE_PER_GRAM to use your local price.`
    )
}

handler.help = ['zakat <wealth>']
handler.tags = ['tools']
handler.command = /^(zakat)$/i

export default handler
