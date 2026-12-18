import { fmt, usage } from '../lib/kit.js'

// Offline reference table (base: USD). Update with REFRESH_CURRENCY_URL or
// override a single rate with CURRENCY_<CODE>.
const RATES = { USD: 1, EUR: 0.92, GBP: 0.79, MAD: 10.05, DZD: 134.5, TND: 3.12, EGP: 48.6, SAR: 3.75, AED: 3.67, QAR: 3.64, KWD: 0.31, TRY: 34.2, CAD: 1.36, JPY: 152, CNY: 7.2, INR: 84 }

const rateOf = (code) => Number(process.env[`CURRENCY_${code}`]) || RATES[code]

const handler = async (m, { args, usedPrefix, command }) => {
    const [amount, from, to] = args
    const value = Number(amount)
    const source = from?.toUpperCase()
    const target = to?.toUpperCase()
    if (!Number.isFinite(value) || !rateOf(source) || !rateOf(target)) {
        return usage(m, usedPrefix, command, `<amount> <${Object.keys(RATES).join('|')}> <${Object.keys(RATES).join('|')}>`)
    }
    const result = (value / rateOf(source)) * rateOf(target)
    await m.reply(`💱 *Currency (offline table)*\n${fmt(value)} ${source} = *${fmt(result)} ${target}*\n\n1 ${source} = ${fmt(rateOf(target) / rateOf(source), 4)} ${target}\n⚠️ Indicative rates; set CURRENCY_<CODE> to override.`)
}

handler.help = ['currency <amount> <from> <to>']
handler.tags = ['tools']
handler.command = /^(currency|fx)$/i

export default handler
