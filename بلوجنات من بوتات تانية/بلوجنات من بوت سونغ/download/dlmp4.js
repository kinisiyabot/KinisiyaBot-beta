import fs from 'fs'
import { cleanup, cookieArgs, downloadFailure, firstFile, isUrl, mimeOf, searchTarget, workDir, ytdlp } from '../lib/media.js'
import { usage } from '../lib/kit.js'

const MAX_SEND = 15 * 1024 * 1024

async function fetchVideo(target, dir, isSearch) {
    const args = [
        ...cookieArgs(),
        '-f',
        'bv*[height<=720]+ba/b[height<=720]/b',
        '--merge-output-format',
        'mp4',
        '--match-filter',
        'duration < 420',
        ...(isSearch ? ['--playlist-items', '1-3'] : ['--no-playlist']),
        '--max-filesize',
        '60M',
        '-o',
        `${dir}/%(id)s.%(ext)s`,
        target,
    ]
    try {
        await ytdlp(args, 240000)
    } catch (error) {
        // A skipped search entry exits non-zero but may still leave a file.
        if (!firstFile(dir)) throw error
    }
    return firstFile(dir)
}

const handler = async (m, { conn, args, usedPrefix, command }) => {
    const query = args.join(' ').trim()
    if (!query) return usage(m, usedPrefix, command, '<title or url>')

    const dir = workDir()
    try {
        await m.react('🎬')
        const file = await fetchVideo(searchTarget(query), dir, !isUrl(query))
        if (!file) return m.reply('❌ No video under 7 minutes was found. Try a different title.')

        if (fs.statSync(file).size > MAX_SEND) {
            return m.reply('❌ That video is too big for WhatsApp. Try `.dlmp3` for the audio.')
        }

        await conn.sendMessage(
            m.chat,
            { video: fs.readFileSync(file), mimetype: mimeOf(file), fileName: file.split('/').pop(), caption: `🎬 ${query}` },
            { quoted: m }
        )
        await m.react('✅')
    } catch (error) {
        await m.react('❌')
        const reason = downloadFailure(error)
        const hint = /403|ffmpeg/i.test(reason) ? '\n🎧 جرب `.dlmp3` باش تاخد الصوت.' : ''
        await m.reply(`❌ Video download failed: ${reason}${hint}`)
    } finally {
        cleanup(dir)
    }
}

handler.help = ['dlmp4 <title or url>']
handler.tags = ['download']
handler.command = /^(dlmp4|video)$/i

export default handler
