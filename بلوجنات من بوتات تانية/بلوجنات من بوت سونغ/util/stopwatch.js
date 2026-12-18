import { humanMs } from '../lib/kit.js'

const handler = async (m, { args, conn }) => {
    conn.stopwatch = conn.stopwatch || {}
    const action = (args[0] || 'start').toLowerCase()
    const state = conn.stopwatch[m.chat]

    if (action === 'start') {
        if (state) return m.reply('⚠️ A stopwatch is already running. Use .stopwatch stop')
        conn.stopwatch[m.chat] = { started: Date.now(), laps: [] }
        return m.reply('⏱ Stopwatch started.')
    }
    if (!state) return m.reply('❌ No stopwatch running. Use .stopwatch start')

    if (action === 'lap') {
        const elapsed = Date.now() - state.started
        state.laps.push(elapsed)
        return m.reply(`🏁 Lap ${state.laps.length}: *${humanMs(elapsed)}*`)
    }
    if (action === 'stop') {
        const elapsed = Date.now() - state.started
        const laps = state.laps.map((lap, i) => `• Lap ${i + 1}: ${humanMs(lap)}`).join('\n')
        delete conn.stopwatch[m.chat]
        return m.reply(`⏹ *Stopped* at *${humanMs(elapsed)}*${laps ? `\n\n${laps}` : ''}`)
    }
    await m.reply('Usage: .stopwatch start | lap | stop')
}

handler.help = ['stopwatch start|lap|stop']
handler.tags = ['tools']
handler.command = /^(stopwatch|sw)$/i

export default handler
