import { store } from '../lib/kit.js'

const handler = async (m, { args }) => {
    const counts = store('tasbih')
    const all = counts.read()
    const current = all[m.sender] || { count: 0, target: 33 }
    const action = (args[0] || 'count').toLowerCase()

    if (action === 'reset') {
        all[m.sender] = { count: 0, target: current.target }
        counts.write(all)
        return m.reply('🔄 Tasbih reset to 0.')
    }
    if (action === 'target') {
        const target = Number(args[1]) || 33
        all[m.sender] = { count: 0, target }
        counts.write(all)
        return m.reply(`🎯 Target set to ${target}.`)
    }

    current.count++
    all[m.sender] = current
    counts.write(all)

    if (current.count % current.target === 0) {
        return m.reply(`✅ Completed ${current.count} — target of ${current.target} reached.`)
    }
    const remaining = current.target - (current.count % current.target)
    await m.reply(`📿 *Tasbih*\n• Count: ${current.count}\n• Target: ${current.target}\n• Remaining: ${remaining}`)
}

handler.help = ['tasbih [count|reset|target N]']
handler.tags = ['tools']
handler.command = /^(tasbih|dhikr)$/i

export default handler
