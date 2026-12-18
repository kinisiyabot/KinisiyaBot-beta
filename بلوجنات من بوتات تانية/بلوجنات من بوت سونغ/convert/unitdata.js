import { fmt, usage } from '../lib/kit.js'

const UNITS = { b: 1, kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3, tb: 1024 ** 4 }

const handler = async (m, { args, usedPrefix, command }) => {
    const [value, from, to] = args
    const amount = Number(value)
    if (!Number.isFinite(amount) || !UNITS[from?.toLowerCase()] || !UNITS[to?.toLowerCase()]) {
        return usage(m, usedPrefix, command, '<value> <b|kb|mb|gb|tb> <b|kb|mb|gb|tb>')
    }
    const result = (amount * UNITS[from.toLowerCase()]) / UNITS[to.toLowerCase()]
    await m.reply(`💾 *Data size*\n${amount} ${from} = *${fmt(result, 6)} ${to}*`)
}

handler.help = ['unitdata <value> <from> <to>']
handler.tags = ['tools']
handler.command = /^(unitdata|datasize)$/i

export default handler
