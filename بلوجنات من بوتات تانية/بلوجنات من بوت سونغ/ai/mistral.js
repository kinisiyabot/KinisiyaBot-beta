import { askAI, aiError, usage, AI } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const prompt = args.join(' ').trim()
    if (!prompt) return usage(m, usedPrefix, command, '<question>')
    try {
        const answer = await askAI([{ role: 'user', content: prompt }], {
            model: process.env.AI_MODEL_MISTRAL || AI.model(),
        })
        await m.reply(answer)
    } catch (error) {
        await aiError(m, error)
    }
}

handler.help = ['askmistral <question>']
handler.tags = ['ai']
handler.command = /^(askmistral)$/i

export default handler
