import { unique, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<lines>')
    const lines = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    const clean = unique(lines)
    await m.reply(`🧹 *Deduplicated*\n• Before: ${lines.length}\n• After: ${clean.length}\n• Removed: ${lines.length - clean.length}\n\n${clean.join('\n')}`)
}

handler.help = ['dedupe <lines>']
handler.tags = ['text']
handler.command = /^(dedupe|uniqlines)$/i

export default handler
