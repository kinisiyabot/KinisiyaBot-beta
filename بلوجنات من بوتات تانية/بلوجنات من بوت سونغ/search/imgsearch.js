import { fetchJson, usage } from '../lib/kit.js'

const handler = async (m, { conn, args, usedPrefix, command }) => {
    const query = args.join(' ').trim()
    if (!query) return usage(m, usedPrefix, command, '<topic>')

    try {
        await m.react('🖼')
        const data = await fetchJson(
            `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
                `filetype:bitmap ${query}`
            )}&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url&iiurlwidth=900&format=json`,
            { timeout: 20000 }
        )
        const pages = Object.values(data?.query?.pages || {})
        const images = pages.map((page) => page.imageinfo?.[0]?.thumburl).filter(Boolean)
        if (!images.length) return m.reply(`❌ No images found for *${query}*.`)

        await conn.sendMessage(
            m.chat,
            { image: { url: images[0] }, caption: `🖼 *${query}*\n${images.length} result(s) from Wikimedia Commons` },
            { quoted: m }
        )
        await m.react('✅')
    } catch (error) {
        await m.react('❌')
        await m.reply(`❌ Image search failed: ${error.message}`)
    }
}

handler.help = ['imgsearch <topic>']
handler.tags = ['search']
handler.command = /^(imgsearch|imagesearch)$/i

export default handler
