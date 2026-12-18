import { humanMs, usage } from '../lib/kit.js'

const parse = (text = '') => {
    const match = /^(\d+)\s*(s|m|h)?$/i.exec(text.trim())
    if (!match) return null
    const unit = { s: 1000, m: 60000, h: 3600000 }[(match[2] || 'm').toLowerCase()]
    return Number(match[1]) * unit
}

const handler = async (m, { args, usedPrefix, command }) => {
    const duration = parse(args[0] || '')
    if (!duration || duration > 6 * 3600000) return usage(m, usedPrefix, command, '<duration e.g. 90s, 5m, 1h>')

    await m.reply(`⏳ Timer started for *${humanMs(duration)}*. I will ping you when it ends.`)
    setTimeout(async () => {
        try {
            await m.reply(`⏰ *Time is up!* (${humanMs(duration)})`)
        } catch {}
    }, duration)
}

handler.help = ['timer <90s|5m|1h>']
handler.tags = ['tools']
handler.command = /^(timer)$/i

export default handler
