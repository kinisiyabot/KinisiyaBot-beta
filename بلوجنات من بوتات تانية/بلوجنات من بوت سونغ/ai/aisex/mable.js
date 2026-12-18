import { askAI, aiError, store } from '../../lib/kit.js'

const PERSONA =
    'You are Mable, a warm and playful companion. You speak in short WhatsApp messages, ' +
    'you are encouraging, curious about the user, and you always stay respectful. ' +
    'Never produce sexual content, never mention being an AI model, and keep answers under 90 words.'

const handler = async (m, { args }) => {
    const prompt = args.join(' ').trim()
    if (!prompt) return m.reply('💬 Say something to Mable: .mable hello!')

    const chats = store('ai-history')
    const all = chats.read()
    const history = Array.isArray(all[m.chat]) ? all[m.chat] : []
    const messages = [{ role: 'system', content: PERSONA }, ...history.slice(-8), { role: 'user', content: prompt }]

    try {
        await m.react('💭')
        const answer = await askAI(messages, { temperature: 0.85 })
        all[m.chat] = [...history.slice(-8), { role: 'user', content: prompt }, { role: 'assistant', content: answer }]
        chats.write(all)
        await m.reply(`🌸 *Mable*\n${answer}`)
    } catch (error) {
        await aiError(m, error)
    }
}

handler.help = ['mable <message>']
handler.tags = ['ai']
handler.command = /^(mable)$/i

export default handler
