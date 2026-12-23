import fs from 'fs'
import { cleanup, cookieArgs, downloadFailure, firstFile, isBlocked, mimeOf, searchTarget, workDir, ytdlp } from '../lib/media.js'
import { usage } from '../lib/kit.js'

const handler = async (m, { conn, args, usedPrefix, command }) => {
    const query = args.join(' ').trim()
    if (!query) return usage(m, usedPrefix, command, '<title or url>')

    const dir = workDir()
    try {
        await m.react('🎬')
        const base = [...cookieArgs(), '--no-playlist', '--max-filesize', '60M', '-o', `${dir}/%(id)s.%(ext)s`, searchTarget(query)]
        try {
            await ytdlp(['-f', 'b[ext=mp4]/b', ...base])
        } catch (first) {
            if (isBlocked(first)) throw first
            await ytdlp(base)
        }
        const file = firstFile(dir)
        if (!file) return m.reply('❌ Nothing was downloaded.')
        await conn.sendMessage(
            m.chat,
            { video: fs.readFileSync(file), mimetype: mimeOf(file), fileName: file.split('/').pop(), caption: `🎬 ${query}` },
            { quoted: m }
        )
        await m.react('✅')
    } catch (error) {
        await m.react('❌')
        await m.reply(`❌ Video download failed: ${downloadFailure(error)}`)
    } finally {
        cleanup(dir)
    }
}

handler.help = ['dlmp4 <title or url>']
handler.tags = ['download']
handler.command = /^(dlmp4|video)$/i

export default handler
