import { store, table } from '../lib/kit.js'

const handler = async (m, { args }) => {
    const lists = store('todos')
    const all = lists.read()
    const items = all[m.chat] || []
    const action = (args[0] || 'list').toLowerCase()

    if (action === 'add') {
        const text = args.slice(1).join(' ').trim()
        if (!text) return m.reply('Usage: .todo add buy milk')
        items.push({ text, done: false, at: Date.now() })
        all[m.chat] = items
        lists.write(all)
        return m.reply(`✅ Added #${items.length}: ${text}`)
    }
    if (action === 'done') {
        const index = Number(args[1])
        if (!items[index - 1]) return m.reply('❌ No such item.')
        items[index - 1].done = true
        all[m.chat] = items
        lists.write(all)
        return m.reply(`✅ Done: ${items[index - 1].text}`)
    }
    if (action === 'remove' || action === 'del') {
        const index = Number(args[1])
        if (!items[index - 1]) return m.reply('❌ No such item.')
        const [removed] = items.splice(index - 1, 1)
        all[m.chat] = items
        lists.write(all)
        return m.reply(`🗑 Removed: ${removed.text}`)
    }
    if (action === 'clear') {
        all[m.chat] = []
        lists.write(all)
        return m.reply('🧹 List cleared.')
    }
    if (!items.length) return m.reply('📝 Empty list. Add one: .todo add buy milk')
    await m.reply(
        `📝 *To-do*\n${table(
            ['#', 'Task', 'Done'],
            items.map((item, i) => [i + 1, item.text, item.done ? '✅' : '⬜'])
        )}\n\n.todo add|done|remove|clear`
    )
}

handler.help = ['todo add|list|done|remove|clear']
handler.tags = ['tools']
handler.command = /^(todo|task)$/i

export default handler
