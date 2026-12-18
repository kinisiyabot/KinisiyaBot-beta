import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args[0]
    if (!input) return usage(m, usedPrefix, command, '<YYYY-MM-DD>')
    const target = new Date(`${input}T00:00:00Z`)
    if (Number.isNaN(target.getTime())) return m.reply('❌ Use the format YYYY-MM-DD.')
    const diff = target - Date.now()
    const days = Math.floor(Math.abs(diff) / 86400000)
    const hours = Math.floor((Math.abs(diff) % 86400000) / 3600000)
    const state = diff >= 0 ? 'remaining' : 'ago'
    await m.reply(`⏳ *Countdown to ${input}*\n${days} days and ${hours} hours ${state}`)
}

handler.help = ['countdown <YYYY-MM-DD>']
handler.tags = ['tools']
handler.command = /^(countdown|until)$/i

export default handler
