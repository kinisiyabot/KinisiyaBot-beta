import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const value = Number(args[0])
    if (!Number.isFinite(value)) return usage(m, usedPrefix, command, '<seconds or milliseconds>')
    const ms = String(args[0]).length >= 13 ? value : value * 1000
    const date = new Date(ms)
    if (Number.isNaN(date.getTime())) return m.reply('❌ Out of range.')
    await m.reply(`⏱ *From timestamp*\n• UTC: ${date.toISOString()}\n• Local: ${date.toString()}`)
}

handler.help = ['fromtimestamp <epoch>']
handler.tags = ['tools']
handler.command = /^(fromtimestamp|fromts)$/i

export default handler
