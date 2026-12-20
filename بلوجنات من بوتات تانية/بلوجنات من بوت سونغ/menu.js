// Section index for everything loaded from this folder.
const SECTION_ORDER = ['ai', 'download', 'search', 'tools', 'text', 'fun']
const SECTION_TITLES = {
    ai: '🤖 AI characters',
    download: '⬇️ Download',
    search: '🔎 Search',
    tools: '🛠 Tools',
    text: '✍️ Text',
    fun: '🎲 Fun',
}

const handler = async (m) => {
    const sections = {}
    for (const [file, plugin] of Object.entries(global.plugins || {})) {
        if (!file.startsWith('songs:') || !(plugin?.command instanceof RegExp)) continue
        const tag = plugin.tags?.[0] || 'other'
        const name = (plugin.help?.[0] || '').split(' ')[0] || plugin.command.source
        ;(sections[tag] = sections[tag] || []).push(name)
    }

    const tags = [...new Set([...SECTION_ORDER.filter((tag) => sections[tag]), ...Object.keys(sections).filter((tag) => !SECTION_ORDER.includes(tag))])]
    const lines = tags.map((tag) => {
        const title = SECTION_TITLES[tag] || `• ${tag}`
        return `${title} (${sections[tag].length})\n${sections[tag].sort().map((name) => `  • .${name}`).join('\n')}`
    })

    await m.reply(`🎵 *Songs sections*\n\n${lines.join('\n\n')}\n\n_${Object.values(sections).flat().length} commands loaded from the Songs folder._`)
}

handler.help = ['songs']
handler.tags = ['tools']
handler.command = /^(songs|songsmenu)$/i

export default handler
