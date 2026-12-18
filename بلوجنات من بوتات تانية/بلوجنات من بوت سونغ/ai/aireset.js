import { store } from '../lib/kit.js'

// Clears the persona chat history used by the character plugins.
const handler = async (m) => {
    const chats = store('ai-history')
    const all = chats.read()
    delete all[m.chat]
    chats.write(all)
    await m.reply('🧹 Conversation memory cleared for this chat.')
}

handler.help = ['aireset']
handler.tags = ['ai']
handler.command = /^(aireset)$/i

export default handler
