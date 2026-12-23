import fs from 'fs'
import { cleanup, firstFile, isUrl, workDir, ytdlp } from '../lib/media.js'
import { usage, fetchJson } from '../lib/kit.js'

// TikTok has two paths: tikwm (works on datacenter IPs, no key) then yt-dlp.
const TIKWM = 'https://www.tikwm.com/api/'

async function fromTikwm(url) {
    const body = await fetchJson(`${TIKWM}?url=${encodeURIComponent(url)}&hd=1`, { timeout: 25000 })
    if (!body || body.code !== 0 || !body.data) throw new Error(body?.msg || 'tikwm returned no data')
    const play = body.data.hdplay || body.data.play || body.data.wmplay
    if (!play) throw new Error('tikwm returned no video url')
    return { videoUrl: play.startsWith('http') ? play : `https://www.tikwm.com${play}`, title: body.data.title || '' }
}

const handler = async (m, { conn, args, usedPrefix, command }) => {
    const url = args[0]
    if (!isUrl(url)) return usage(m, usedPrefix, command, '<tiktok url>')

    try {
        await m.react('🎵')
        const caption = args.slice(1).join(' ').trim()
        try {
            const info = await fromTikwm(url)
            const res = await fetch(info.videoUrl, { signal: AbortSignal.timeout(90000), headers: { 'User-Agent': 'Mozilla/5.0' } })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const buffer = Buffer.from(await res.arrayBuffer())
            await conn.sendMessage(
                m.chat,
                { video: buffer, mimetype: 'video/mp4', fileName: 'tiktok.mp4', caption: caption || info.title || '🎵 TikTok' },
                { quoted: m }
            )
        } catch (apiError) {
            const dir = workDir()
            try {
                await ytdlp(['-f', 'b', '--no-playlist', '--max-filesize', '50M', '-o', `${dir}/%(id)s.%(ext)s`, url], 120000)
                const file = firstFile(dir)
                if (!file) throw apiError
                await conn.sendMessage(
                    m.chat,
                    { video: fs.readFileSync(file), mimetype: 'video/mp4', fileName: 'tiktok.mp4', caption: caption || '🎵 TikTok' },
                    { quoted: m }
                )
            } finally {
                cleanup(dir)
            }
        }
        await m.react('✅')
    } catch (error) {
        await m.react('❌')
        await m.reply(`❌ TikTok download failed: ${error.message}`)
    }
}

handler.help = ['ttdl <url>']
handler.tags = ['download']
handler.command = /^(ttdl|tiktokdl)$/i

export default handler
