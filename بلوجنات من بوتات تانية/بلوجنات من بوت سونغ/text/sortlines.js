import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<lines>')
    const lines = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    await m.reply(`🔤 *Sorted (${lines.length} lines)*\n${lines.sort((a, b) => a.localeCompare(b)).join('\n')}`)
}

handler.help = ['sortlines <lines>']
handler.tags = ['text']
handler.command = /^(sortlines|sorttext)$/i

export default handler
