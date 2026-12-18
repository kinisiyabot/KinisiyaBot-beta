import { usage } from '../lib/kit.js'

const FIELD = [
    { name: 'minute', min: 0, max: 59 },
    { name: 'hour', min: 0, max: 23 },
    { name: 'day of month', min: 1, max: 31 },
    { name: 'month', min: 1, max: 12 },
    { name: 'day of week', min: 0, max: 6 },
]

const describe = (field, value) => {
    if (value === '*') return `every ${field.name}`
    if (value.startsWith('*/')) return `every ${value.slice(2)} ${field.name}s`
    if (value.includes(',')) return `${field.name}s ${value.split(',').join(', ')}`
    if (value.includes('-')) {
        const [from, to] = value.split('-')
        return `${field.name} ${from} through ${to}`
    }
    return `${field.name} ${value}`
}

const handler = async (m, { args, usedPrefix, command }) => {
    const parts = args.join(' ').trim().split(/\s+/).filter(Boolean)
    if (parts.length < 5) return usage(m, usedPrefix, command, '"<min> <hour> <dom> <month> <dow>"')
    const explanation = parts.slice(0, 5).map((value, i) => describe(FIELD[i], value))
    await m.reply(`⏰ *Cron: ${parts.slice(0, 5).join(' ')}*\n${explanation.map((line) => `• ${line}`).join('\n')}`)
}

handler.help = ['cron "<min> <hour> <dom> <month> <dow>"']
handler.tags = ['tools']
handler.command = /^(cron|cronexplain)$/i

export default handler
