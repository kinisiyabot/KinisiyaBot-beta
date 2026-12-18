import { words, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    await m.reply(`🍢 *kebab-case*\n${words(input).join('-')}`)
}

handler.help = ['kebabcase <text>']
handler.tags = ['text']
handler.command = /^(kebabcase|kebab)$/i

export default handler
