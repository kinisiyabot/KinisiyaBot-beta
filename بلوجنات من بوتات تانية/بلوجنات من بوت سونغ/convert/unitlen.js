import { usage } from '../lib/kit.js'

const UNITS = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 }

const handler = async (m, { args, usedPrefix, command }) => {
    const [value, from, to] = args
    const amount = Number(value)
    if (!Number.isFinite(amount) || !UNITS[from?.toLowerCase()] || !UNITS[to?.toLowerCase()]) {
        return usage(m, usedPrefix, command, `<value> <${Object.keys(UNITS).join('|')}> <${Object.keys(UNITS).join('|')}>`)
    }
    const meters = amount * UNITS[from.toLowerCase()]
    const result = meters / UNITS[to.toLowerCase()]
    await m.reply(`📏 *Length*\n${amount} ${from} = *${Number(result.toPrecision(8))} ${to}*`)
}

handler.help = ['unitlen <value> <from> <to>']
handler.tags = ['tools']
handler.command = /^(unitlen|length)$/i

export default handler
