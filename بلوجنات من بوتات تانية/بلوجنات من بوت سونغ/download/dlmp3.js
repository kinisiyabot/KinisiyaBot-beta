import fs from 'fs'
import yts from 'yt-search'
import {
    MAX_SEND_BYTES,
    cleanup,
    cookieArgs,
    downloadFailure,
    firstFile,
    mimeOf,
    searchTarget,
    shrinkAudio,
    soundcloudTarget,
    workDir,
    ytdlp,
} from '../lib/media.js'
import { usage } from '../lib/kit.js'

// ffmpeg-static ships with the bot, so yt-dlp extracts a real mp3.
async function fetchAudio(target, dir, isSearch) {
    const args = [
        ...cookieArgs(),
        '-x',
        '--audio-format',
        'mp3',
        '--audio-quality',
        '7',
        '--match-filter',
        'duration < 600',
        ...(isSearch ? ['--playlist-items', '1-3'] : ['--no-playlist']),
        '--max-filesize',
        '40M',
        '-o',
        `${dir}/%(id)s.%(ext)s`,
        target,
    ]
    // yt-dlp exits non-zero when a search skips entries, so the file on disk
    // is the real signal.
    try {
        await ytdlp(args)
    } catch (error) {
        if (!firstFile(dir)) throw error
    }
    return firstFile(dir)
}

const handler = async (m, { conn, args, usedPrefix, command }) => {
    const query = args.join(' ').trim()
    if (!query) return usage(m, usedPrefix, command, '<title or url>')

    const dir = workDir()
    const isSearch = !/^https?:\/\//i.test(query)
    try {
        await m.react('🎧')
        let file = null
        let source = 'YouTube'
        try {
            file = await fetchAudio(searchTarget(query), dir, isSearch)
        } catch (youtubeError) {
            if (!isSearch && !/youtu/i.test(query)) throw youtubeError
        }
        // A search can finish without an error yet yield nothing (every hit
        // longer than the filter), so the fallback keys off the file itself.
        if (!file) {
            source = 'SoundCloud'
            cleanup(dir)
            fs.mkdirSync(dir, { recursive: true })
            // A YouTube link is useless to SoundCloud, so search its title.
            let fallback = query
            if (!isSearch) {
                try {
                    const info = await yts(query)
                    fallback = info?.videos?.[0]?.title || info?.title || query
                } catch {}
            }
            file = await fetchAudio(soundcloudTarget(fallback), dir, true)
        }
        if (!file) return m.reply('❌ No track under 10 minutes was found. Try a different title.')
        if (fs.statSync(file).size > MAX_SEND_BYTES) {
            file = await shrinkAudio(file, dir)
            if (fs.statSync(file).size > MAX_SEND_BYTES) {
                return m.reply('❌ That track is too long for WhatsApp. Try a shorter one.')
            }
        }
        await conn.sendMessage(
            m.chat,
            { audio: fs.readFileSync(file), mimetype: mimeOf(file), fileName: file.split('/').pop() },
            { quoted: m }
        )
        await m.react('✅')
        if (source !== 'YouTube') await m.reply(`🎧 ${source} · ${query}`)
    } catch (error) {
        await m.react('❌')
        await m.reply(`❌ Audio download failed: ${downloadFailure(error)}`)
    } finally {
        cleanup(dir)
    }
}

handler.help = ['dlmp3 <title or url>']
handler.tags = ['download']
handler.command = /^(dlmp3|song)$/i

export default handler
