import { dayKey, store } from '../lib/kit.js'

const handler = async (m, { args }) => {
    const habits = store('habits')
    const all = habits.read()
    const mine = all[m.sender] || {}
    const action = (args[0] || 'list').toLowerCase()

    if (action === 'add') {
        const name = args.slice(1).join(' ').trim().toLowerCase()
        if (!name) return m.reply('Usage: .habit add drink water')
        mine[name] = mine[name] || []
        all[m.sender] = mine
        habits.write(all)
        return m.reply(`✅ Habit added: *${name}*`)
    }
    if (action === 'check') {
        const name = args.slice(1).join(' ').trim().toLowerCase()
        if (!mine[name]) return m.reply('❌ No such habit. Add it first: .habit add <name>')
        const today = dayKey()
        if (mine[name].includes(today)) return m.reply('☑️ Already checked today.')
        mine[name].push(today)
        all[m.sender] = mine
        habits.write(all)
        return m.reply(`✅ Checked *${name}* for today (${mine[name].length} total).`)
    }

    const names = Object.keys(mine)
    if (!names.length) return m.reply('🌱 No habits yet. Add one: .habit add drink water')
    const lines = names.map((name) => {
        const days = mine[name]
        let streak = 0
        const today = new Date()
        for (let i = 0; i < 365; i++) {
            const day = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10)
            if (days.includes(day)) streak++
            else break
        }
        return `• ${name}: ${days.length} days (streak ${streak})`
    })
    await m.reply(`🌱 *Habits*\n${lines.join('\n')}\n\n.habit check <name>`)
}

handler.help = ['habit add|check|list']
handler.tags = ['tools']
handler.command = /^(habit|habits)$/i

export default handler
