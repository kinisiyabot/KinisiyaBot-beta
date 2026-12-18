import { store } from '../lib/kit.js'

const handler = async (m, { args }) => {
    const notes = store('notes')
    const all = notes.read()
    const mine = all[m.chat] || {}
    const action = (args[0] || 'list').toLowerCase()

    if (action === 'save') {
        const name = (args[1] || '').toLowerCase()
        const text = args.slice(2).join(' ').trim()
        if (!name || !text) return m.reply('Usage: .note save <name> <text>')
        mine[name] = text
        all[m.chat] = mine
        notes.write(all)
        return m.reply(`💾 Saved note *${name}*.`)
    }
    if (action === 'delete' || action === 'del') {
        const name = (args[1] || '').toLowerCase()
        if (!mine[name]) return m.reply('❌ No such note.')
        delete mine[name]
        all[m.chat] = mine
        notes.write(all)
        return m.reply(`🗑 Deleted note *${name}*.`)
    }
    if (action === 'get') {
        const name = (args[1] || '').toLowerCase()
        if (!mine[name]) return m.reply('❌ No such note.')
        return m.reply(`📌 *${name}*\n${mine[name]}`)
    }
    if (!Object.keys(mine).length) return m.reply('📒 No notes yet. Save one: .note save wifi mypassword')
    await m.reply(`📒 *Notes*\n${Object.keys(mine).map((name) => `• ${name}`).join('\n')}\n\n.note get <name>`)
}

handler.help = ['note save|get|list|delete']
handler.tags = ['tools']
handler.command = /^(note|notes)$/i

export default handler
