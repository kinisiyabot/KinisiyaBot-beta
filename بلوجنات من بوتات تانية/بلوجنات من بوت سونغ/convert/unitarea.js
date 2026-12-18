import { usage } from '../lib/kit.js'

const UNITS = { mm2: 1e-6, cm2: 1e-4, m2: 1, km2: 1e6, ha: 10000, acre: 4046.8564224, ft2: 0.09290304, mi2: 2589988.110336 }

const handler = async (m, { args, usedPrefix, command }) => {
    const [value, from, to] = args
    const amount = Number(value)
    if (!Number.isFinite(amount) || !UNITS[from?.toLowerCase()] || !UNITS[to?.toLowerCase()]) {
        return usage(m, usedPrefix, command, `<value> <${Object.keys(UNITS).join('|')}> <${Object.keys(UNITS).join('|')}>`)
    }
    const result = (amount * UNITS[from.toLowerCase()]) / UNITS[to.toLowerCase()]
    await m.reply(`📐 *Area*\n${amount} ${from} = *${Number(result.toPrecision(8))} ${to}*`)
}

handler.help = ['unitarea <value> <from> <to>']
handler.tags = ['tools']
handler.command = /^(unitarea|area)$/i

export default handler
