import { code, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const pattern = args[0]
    const text = args.slice(1).join(' ').trim() || m.quoted?.text || ''
    if (!pattern || !text) return usage(m, usedPrefix, command, '<pattern> <text>')
    try {
        const match = pattern.match(/^\/(.*)\/([gimsuy]*)$/)
        const re = match ? new RegExp(match[1], match[2]) : new RegExp(pattern, 'g')
        const found = [...text.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))]
        if (!found.length) return m.reply('🔍 No matches.')
        const lines = found.slice(0, 20).map((hit) => `• "${hit[0]}" at ${hit.index}${hit.groups ? ` groups: ${JSON.stringify(hit.groups)}` : ''}`)
        await m.reply(`🔍 *${found.length} match(es)*\n${code(lines.join('\n'))}`)
    } catch (error) {
        await m.reply(`❌ Invalid regex: ${error.message}`)
    }
}

handler.help = ['regex <pattern> <text>']
handler.tags = ['tools']
handler.command = /^(regex|regexp)$/i

export default handler
