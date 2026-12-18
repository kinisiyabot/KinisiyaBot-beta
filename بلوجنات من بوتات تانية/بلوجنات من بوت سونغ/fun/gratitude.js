import { dayKey, store } from '../lib/kit.js'

const handler = async (m, { args }) => {
    const journal = store('gratitude')
    const all = journal.read()
    const mine = all[m.sender] || {}
    const text = args.join(' ').trim()

    if (!text) {
        const entries = Object.entries(mine).slice(-5)
        if (!entries.length) return m.reply('🌱 Write your first entry: .gratitude I am thankful for…')
        let streak = 0
        const today = new Date()
        for (let i = 0; i < 365; i++) {
            const day = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10)
            if (mine[day]) streak++
            else break
        }
        return m.reply(`🌱 *Gratitude journal*\n• Streak: ${streak} day(s)\n\n${entries.map(([day, value]) => `${day}: ${value}`).join('\n')}`)
    }

    mine[dayKey()] = text
    all[m.sender] = mine
    journal.write(all)
    await m.reply(`🌱 Saved for today: _${text}_\n\nType .gratitude to see your streak.`)
}

handler.help = ['gratitude [text]']
handler.tags = ['fun']
handler.command = /^(gratitude|thanks)$/i

export default handler
