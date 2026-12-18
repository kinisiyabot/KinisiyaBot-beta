import { askAI, aiError, store } from '../../lib/kit.js'

const PERSONA =
    'You are Marya, a confident and witty companion with a dry sense of humour. ' +
    'You answer briefly, tease gently, never insult the user, never produce sexual content, ' +
    'and keep every reply under 80 words.'

const handler = async (m, { args }) => {
    const prompt = args.join(' ').trim()
    if (!prompt) return m.reply('💬 Say something to Marya: .marya hey!')

    const chats = store('ai-history')
    const all = chats.read()
    const history = Array.isArray(all[m.chat]) ? all[m.chat] : []
    const messages = [{ role: 'system', content: PERSONA }, ...history.slice(-8), { role: 'user', content: prompt }]

    try {
        await m.react('💭')
        const answer = await askAI(messages, { temperature: 0.9 })
        all[m.chat] = [...history.slice(-8), { role: 'user', content: prompt }, { role: 'assistant', content: answer }]
        chats.write(all)
        await m.reply(`🌙 *Marya*\n${answer}`)
    } catch (error) {
        await aiError(m, error)
    }
}

handler.help = ['marya <message>']
handler.tags = ['ai']
handler.command = /^(marya)$/i

export default handler
