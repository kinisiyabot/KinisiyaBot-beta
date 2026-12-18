import { usage } from '../lib/kit.js'

const isoWeek = (date) => {
    const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
    const day = target.getUTCDay() || 7
    target.setUTCDate(target.getUTCDate() + 4 - day)
    const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1))
    return { year: target.getUTCFullYear(), week: Math.ceil(((target - yearStart) / 86400000 + 1) / 7) }
}

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args[0] || new Date().toISOString().slice(0, 10)
    const date = new Date(`${input}T00:00:00Z`)
    if (Number.isNaN(date.getTime())) return usage(m, usedPrefix, command, '[YYYY-MM-DD]')
    const { year, week } = isoWeek(date)
    await m.reply(`🗓 *ISO week*\n${input} → ${year}-W${String(week).padStart(2, '0')}`)
}

handler.help = ['isoweek [YYYY-MM-DD]']
handler.tags = ['tools']
handler.command = /^(isoweek|weeknumber)$/i

export default handler
