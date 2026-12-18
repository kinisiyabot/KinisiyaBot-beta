import { askAI, aiError, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const prompt = args.join(' ').trim()
    if (!prompt) return usage(m, usedPrefix, command, '<question>')
    try {
        await m.react('🤖')
        const answer = await askAI([{ role: 'user', content: prompt }])
        await m.reply(answer)
    } catch (error) {
        await aiError(m, error)
    }
}

handler.help = ['askai <question>']
handler.tags = ['ai']
handler.command = /^(askai)$/i

export default handler
