import { usage } from '../lib/kit.js'

const items = (xml = '') =>
    [...String(xml).matchAll(/<item>([\s\S]*?)<\/item>/g)].map((match) => {
        const block = match[1]
        const pick = (tag) => {
            const found = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`).exec(block)
            return found ? found[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').trim() : ''
        }
        return { title: pick('title'), source: pick('source'), date: pick('pubDate') }
    })

const handler = async (m, { args, usedPrefix, command }) => {
    const query = args.join(' ').trim()
    if (!query) return usage(m, usedPrefix, command, '<topic>')

    try {
        await m.react('📰')
        const response = await fetch(
            `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`,
            { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0' } }
        )
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const xml = await response.text()
        const news = items(xml).slice(0, 5)
        if (!news.length) return m.reply(`❌ No news found for *${query}*.`)
        await m.reply(`📰 *News: ${query}*\n\n${news.map((item, i) => `${i + 1}. ${item.title}${item.source ? ` — _${item.source}_` : ''}`).join('\n')}`)
    } catch (error) {
        await m.react('❌')
        await m.reply(`❌ News search failed: ${error.message}`)
    }
}

handler.help = ['newsearch <topic>']
handler.tags = ['search']
handler.command = /^(newsearch|news)$/i

export default handler
