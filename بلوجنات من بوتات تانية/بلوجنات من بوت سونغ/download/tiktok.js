import fs from 'fs'
import { cleanup, firstFile, workDir, ytdlp } from '../lib/media.js'
import { usage } from '../lib/kit.js'

// TikTok through yt-dlp: one direct file, no ffmpeg merge needed.
const handler = async (m, { conn, args, usedPrefix, command }) => {
    const url = args[0]
    if (!/^https?:\/\//i.test(url || '')) return usage(m, usedPrefix, command, '<tiktok url>')

    const dir = workDir()
    try {
        await m.react('🎵')
        await ytdlp(['-f', 'b', '--no-playlist', '--max-filesize', '50M', '-o', `${dir}/%(id)s.%(ext)s`, url], 120000)
        const file = firstFile(dir)
        if (!file) return m.reply('❌ Nothing was downloaded.')
        const caption = args.slice(1).join(' ').trim() || '🎵 TikTok'
        await conn.sendMessage(
            m.chat,
            { video: fs.readFileSync(file), mimetype: 'video/mp4', fileName: 'tiktok.mp4', caption },
            { quoted: m }
        )
        await m.react('✅')
    } catch (error) {
        await m.react('❌')
        const message = /not installed|ENOENT/i.test(String(error.message)) ? 'yt-dlp is not installed on the server.' : error.message
        await m.reply(`❌ TikTok download failed: ${message}`)
    } finally {
        cleanup(dir)
    }
}

handler.help = ['ttdl <url>']
handler.tags = ['download']
handler.command = /^(ttdl|tiktokdl)$/i

export default handler
