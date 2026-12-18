import { humanMs, store, usage } from '../lib/kit.js'

export const parseDuration = (text = '') => {
    const match = /^(\d+)\s*(s|m|h|d)$/i.exec(text.trim())
    if (!match) return null
    const unit = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[match[2].toLowerCase()]
    return Number(match[1]) * unit
}

const handler = async (m, { args, usedPrefix, command, conn }) => {
    const duration = parseDuration(args[0] || '')
    const text = args.slice(1).join(' ').trim()
    if (!duration || !text) return usage(m, usedPrefix, command, '<10m|2h|1d> <reminder>')
    if (duration > 7 * 86400000) return m.reply('❌ Maximum reminder is 7 days.')

    const reminders = store('reminders')
    const all = reminders.read()
    const id = `${Date.now()}`
    all[id] = { chat: m.chat, sender: m.sender, text, due: Date.now() + duration }
    reminders.write(all)

    setTimeout(async () => {
        try {
            await conn.sendMessage(m.chat, { text: `⏰ *Reminder*\n${text}\n\n_Requested by @${m.sender.split('@')[0]}_`, mentions: [m.sender] })
        } catch {}
        const latest = reminders.read()
        delete latest[id]
        reminders.write(latest)
    }, duration)

    await m.reply(`⏰ Reminder set for *${humanMs(duration)}* from now.`)
}

handler.help = ['remind <10m|2h|1d> <text>']
handler.tags = ['tools']
handler.command = /^(remind|reminder)$/i

export default handler
