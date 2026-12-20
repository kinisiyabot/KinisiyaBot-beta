import fs from 'fs'
import { cleanup, firstFile, searchTarget, workDir, ytdlp } from '../lib/media.js'
import { usage } from '../lib/kit.js'

const handler = async (m, { conn, args, usedPrefix, command }) => {
    const query = args.join(' ').trim()
    if (!query) return usage(m, usedPrefix, command, '<title or url>')

    const dir = workDir()
    try {
        await m.react('🎬')
        await ytdlp([
            '-f', 'b[ext=mp4][height<=720]/b[height<=720]/b',
            '--no-playlist', '--max-filesize', '60M',
            '-o', `${dir}/%(title).60s.%(ext)s`,
            searchTarget(query),
        ])
        const file = firstFile(dir)
        if (!file) return m.reply('❌ Nothing was downloaded.')
        await conn.sendMessage(
            m.chat,
            { video: fs.readFileSync(file), mimetype: 'video/mp4', fileName: `${query.slice(0, 40)}.mp4`, caption: `🎬 ${query}` },
            { quoted: m }
        )
        await m.react('✅')
    } catch (error) {
        await m.react('❌')
        const message = /not installed|ENOENT/i.test(String(error.message)) ? 'yt-dlp is not installed on the server.' : error.message
        await m.reply(`❌ Video download failed: ${message}`)
    } finally {
        cleanup(dir)
    }
}

handler.help = ['dlmp4 <title or url>']
handler.tags = ['download']
handler.command = /^(dlmp4|video)$/i

export default handler
