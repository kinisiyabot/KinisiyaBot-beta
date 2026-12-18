import { usage } from '../lib/kit.js'

const UNITS = { ml: 0.001, l: 1, m3: 1000, cup: 0.24, pt: 0.473176, qt: 0.946353, gal: 3.785412 }

const handler = async (m, { args, usedPrefix, command }) => {
    const [value, from, to] = args
    const amount = Number(value)
    if (!Number.isFinite(amount) || !UNITS[from?.toLowerCase()] || !UNITS[to?.toLowerCase()]) {
        return usage(m, usedPrefix, command, `<value> <${Object.keys(UNITS).join('|')}> <${Object.keys(UNITS).join('|')}>`)
    }
    const result = (amount * UNITS[from.toLowerCase()]) / UNITS[to.toLowerCase()]
    await m.reply(`🧪 *Volume*\n${amount} ${from} = *${Number(result.toPrecision(8))} ${to}*`)
}

handler.help = ['unitvol <value> <from> <to>']
handler.tags = ['tools']
handler.command = /^(unitvol|volume)$/i

export default handler
