import { usage } from '../lib/kit.js'

const toCelsius = { c: (v) => v, f: (v) => (v - 32) * (5 / 9), k: (v) => v - 273.15 }
const fromCelsius = { c: (v) => v, f: (v) => v * (9 / 5) + 32, k: (v) => v + 273.15 }

const handler = async (m, { args, usedPrefix, command }) => {
    const [value, from, to] = args
    const amount = Number(value)
    const source = from?.toLowerCase()
    const target = to?.toLowerCase()
    if (!Number.isFinite(amount) || !toCelsius[source] || !fromCelsius[target]) {
        return usage(m, usedPrefix, command, '<value> <c|f|k> <c|f|k>')
    }
    const result = fromCelsius[target](toCelsius[source](amount))
    await m.reply(`🌡 *Temperature*\n${amount}°${source.toUpperCase()} = *${result.toFixed(2)}°${target.toUpperCase()}*`)
}

handler.help = ['unittemp <value> <c|f|k> <c|f|k>']
handler.tags = ['tools']
handler.command = /^(unittemp|temp)$/i

export default handler
