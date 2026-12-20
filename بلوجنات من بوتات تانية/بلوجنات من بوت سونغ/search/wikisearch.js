import { fetchJson, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const query = args.join(' ').trim()
    if (!query) return usage(m, usedPrefix, command, '<topic>')

    try {
        await m.react('🔎')
        const search = await fetchJson(
            `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=1`,
            { timeout: 15000 }
        )
        const title = search?.query?.search?.[0]?.title
        if (!title) return m.reply(`❌ Nothing found for *${query}*.`)

        const summary = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, { timeout: 15000 })
        await m.reply(
            `📚 *${summary.title}*\n\n${summary.extract || 'No summary available.'}\n\n🔗 ${summary.content_urls?.desktop?.page || ''}`
        )
    } catch (error) {
        await m.react('❌')
        await m.reply(`❌ Search failed: ${error.message}`)
    }
}

handler.help = ['wikisearch <topic>']
handler.tags = ['search']
handler.command = /^(wikisearch|wiki)$/i

export default handler
