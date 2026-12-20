import { searchTarget, ytdlp } from '../lib/media.js'
import { fmt, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const query = args.join(' ').trim()
    if (!query) return usage(m, usedPrefix, command, '<title or url>')

    try {
        await m.react('🔎')
        const { stdout } = await ytdlp(['-J', '--no-playlist', '--no-warnings', searchTarget(query)], 90000)
        const info = JSON.parse(stdout)
        await m.reply(
            `🎬 *${info.title}*\n` +
                `• Channel: ${info.uploader || info.channel || '—'}\n` +
                `• Duration: ${Math.floor((info.duration || 0) / 60)}m ${Math.round((info.duration || 0) % 60)}s\n` +
                `• Views: ${fmt(info.view_count || 0)}\n` +
                `• Uploaded: ${(info.upload_date || '').replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3')}\n` +
                `• URL: ${info.webpage_url || ''}`
        )
    } catch (error) {
        await m.react('❌')
        await m.reply(`❌ Could not read that media: ${error.message}`)
    }
}

handler.help = ['dlinfo <title or url>']
handler.tags = ['download']
handler.command = /^(dlinfo|mediainfo)$/i

export default handler
