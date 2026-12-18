import { usage } from '../lib/kit.js'

const parse = (value) => {
    const date = new Date(`${value}T00:00:00Z`)
    return Number.isNaN(date.getTime()) ? null : date
}

const handler = async (m, { args, usedPrefix, command }) => {
    const [from, to] = args
    const start = parse(from)
    const end = parse(to || new Date().toISOString().slice(0, 10))
    if (!start || !end) return usage(m, usedPrefix, command, '<YYYY-MM-DD> [YYYY-MM-DD]')
    const days = Math.round(Math.abs(end - start) / 86400000)
    await m.reply(`📅 *Days between*\n${from} → ${to || 'today'}\n• ${days} days\n• ${Math.round(days / 7)} weeks\n• ~${(days / 30.44).toFixed(1)} months`)
}

handler.help = ['daysbetween <date> [date]']
handler.tags = ['tools']
handler.command = /^(daysbetween|datediff)$/i

export default handler
