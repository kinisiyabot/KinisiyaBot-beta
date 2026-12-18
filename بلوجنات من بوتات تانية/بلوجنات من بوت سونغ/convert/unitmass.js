import { usage } from '../lib/kit.js'

const UNITS = { mg: 1e-6, g: 0.001, kg: 1, t: 1000, oz: 0.0283495, lb: 0.453592 }

const handler = async (m, { args, usedPrefix, command }) => {
    const [value, from, to] = args
    const amount = Number(value)
    if (!Number.isFinite(amount) || !UNITS[from?.toLowerCase()] || !UNITS[to?.toLowerCase()]) {
        return usage(m, usedPrefix, command, `<value> <${Object.keys(UNITS).join('|')}> <${Object.keys(UNITS).join('|')}>`)
    }
    const result = (amount * UNITS[from.toLowerCase()]) / UNITS[to.toLowerCase()]
    await m.reply(`⚖️ *Mass*\n${amount} ${from} = *${Number(result.toPrecision(8))} ${to}*`)
}

handler.help = ['unitmass <value> <from> <to>']
handler.tags = ['tools']
handler.command = /^(unitmass|mass)$/i

export default handler
