import { dayKey, store, usage } from '../lib/kit.js'

const MOODS = ['😞', '😕', '😐', '🙂', '😄']

const handler = async (m, { args, usedPrefix, command }) => {
    const logs = store('moods')
    const all = logs.read()
    const entry = all[m.sender] || {}

    if (!args.length) {
        const history = Object.entries(entry).slice(-7)
        if (!history.length) return usage(m, usedPrefix, command, '<1-5> [note]')
        const average = history.reduce((sum, [, value]) => sum + value.score, 0) / history.length
        return m.reply(
            `📈 *Your mood (last ${history.length} days)*\n` +
                history.map(([day, value]) => `${day}: ${MOODS[value.score - 1]} ${value.note || ''}`.trim()).join('\n') +
                `\n\nAverage: ${average.toFixed(1)}/5`
        )
    }

    const score = Number(args[0])
    if (!Number.isInteger(score) || score < 1 || score > 5) return usage(m, usedPrefix, command, '<1-5> [note]')
    entry[dayKey()] = { score, note: args.slice(1).join(' ').trim() }
    all[m.sender] = entry
    logs.write(all)
    await m.reply(`✅ Logged ${MOODS[score - 1]} (${score}/5) for today.`)
}

handler.help = ['mood [1-5] [note]']
handler.tags = ['fun']
handler.command = /^(mood)$/i

export default handler
