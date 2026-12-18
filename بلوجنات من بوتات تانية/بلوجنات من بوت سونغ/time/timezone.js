import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const zone = args.join('/').trim() || 'UTC'
    try {
        const now = new Date()
        const date = new Intl.DateTimeFormat('en-GB', {
            timeZone: zone,
            dateStyle: 'full',
            timeStyle: 'long',
        }).format(now)
        await m.reply(`🕰 *${zone}*\n${date}`)
    } catch {
        await m.reply(`❌ Unknown time zone "${zone}".\nTry: Africa/Casablanca, Europe/Paris, Asia/Tokyo`)
    }
}

handler.help = ['timezone <Area/City>']
handler.tags = ['tools']
handler.command = /^(timezone|tz)$/i

export default handler
