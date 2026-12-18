import { words, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    await m.reply(`🐍 *snake_case*\n${words(input).join('_')}`)
}

handler.help = ['snakecase <text>']
handler.tags = ['text']
handler.command = /^(snakecase|snake)$/i

export default handler
