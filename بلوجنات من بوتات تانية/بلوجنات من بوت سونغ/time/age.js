import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args[0]
    if (!input) return usage(m, usedPrefix, command, '<YYYY-MM-DD>')
    const birth = new Date(`${input}T00:00:00Z`)
    if (Number.isNaN(birth.getTime())) return m.reply('❌ Use the format YYYY-MM-DD.')
    const now = new Date()
    if (birth > now) return m.reply('❌ That date is in the future.')
    let years = now.getUTCFullYear() - birth.getUTCFullYear()
    let months = now.getUTCMonth() - birth.getUTCMonth()
    let days = now.getUTCDate() - birth.getUTCDate()
    if (days < 0) {
        months--
        days += new Date(now.getUTCFullYear(), now.getUTCMonth(), 0).getDate()
    }
    if (months < 0) {
        years--
        months += 12
    }
    const totalDays = Math.floor((now - birth) / 86400000)
    await m.reply(`🎂 *Age*\n• ${years} years, ${months} months, ${days} days\n• Total days: ${totalDays.toLocaleString('en-US')}\n• Total hours: ${(totalDays * 24).toLocaleString('en-US')}`)
}

handler.help = ['age <YYYY-MM-DD>']
handler.tags = ['tools']
handler.command = /^(age|birthday)$/i

export default handler
