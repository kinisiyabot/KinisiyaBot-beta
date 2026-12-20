import { fetchJson, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const word = args[0]
    if (!word) return usage(m, usedPrefix, command, '<word>')

    try {
        await m.react('🔎')
        const data = await fetchJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { timeout: 15000 })
        const entry = data?.[0]
        if (!entry) return m.reply(`❌ No definition for *${word}*.`)

        const lines = []
        for (const meaning of (entry.meanings || []).slice(0, 3)) {
            lines.push(`*${meaning.partOfSpeech}*`)
            for (const definition of (meaning.definitions || []).slice(0, 2)) {
                lines.push(`• ${definition.definition}`)
                if (definition.example) lines.push(`  _${definition.example}_`)
            }
        }
        await m.reply(`📖 *${entry.word}*${entry.phonetic ? ` ${entry.phonetic}` : ''}\n\n${lines.join('\n')}`)
    } catch (error) {
        await m.react('❌')
        await m.reply(`❌ Definition lookup failed: ${error.message}`)
    }
}

handler.help = ['dictsearch <word>']
handler.tags = ['search']
handler.command = /^(dictsearch|define)$/i

export default handler
