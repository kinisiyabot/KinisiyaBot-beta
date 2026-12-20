import { usage } from '../lib/kit.js'

const LIMIT = 60 * 1024 * 1024

const handler = async (m, { conn, args, usedPrefix, command }) => {
    const url = args[0]
    if (!/^https?:\/\//i.test(url || '')) return usage(m, usedPrefix, command, '<direct url>')

    try {
        await m.react('⬇️')
        const response = await fetch(url, { signal: AbortSignal.timeout(60000) })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const size = Number(response.headers.get('content-length') || 0)
        if (size > LIMIT) return m.reply(`❌ File is too large (${(size / 1048576).toFixed(1)} MB, limit 60 MB).`)

        const buffer = Buffer.from(await response.arrayBuffer())
        const type = response.headers.get('content-type') || ''
        const name = decodeURIComponent(new URL(url).pathname.split('/').pop() || 'file')

        const content = type.startsWith('image/')
            ? { image: buffer, caption: name }
            : type.startsWith('video/')
              ? { video: buffer, caption: name }
              : type.startsWith('audio/')
                ? { audio: buffer, mimetype: type, fileName: name }
                : { document: buffer, mimetype: type || 'application/octet-stream', fileName: name }

        await conn.sendMessage(m.chat, content, { quoted: m })
        await m.react('✅')
    } catch (error) {
        await m.react('❌')
        await m.reply(`❌ Download failed: ${error.message}`)
    }
}

handler.help = ['dlfile <url>']
handler.tags = ['download']
handler.command = /^(dlfile|download)$/i

export default handler
