import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args[0] || new Date().toISOString().slice(0, 10)
    const date = new Date(`${input}T00:00:00Z`)
    if (Number.isNaN(date.getTime())) return usage(m, usedPrefix, command, '[YYYY-MM-DD]')
    const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' }).format(date)
    const dayOfYear = Math.floor((date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86400000)
    await m.reply(`📅 *${input}*\n• ${weekday}\n• Day of year: ${dayOfYear}\n• Leap year: ${new Date(date.getUTCFullYear(), 1, 29).getUTCDate() === 29 ? 'yes' : 'no'}`)
}

handler.help = ['weekday [YYYY-MM-DD]']
handler.tags = ['tools']
handler.command = /^(weekday|whatday)$/i

export default handler
