import { code, usage } from '../lib/kit.js'

const escapeCell = (value) => {
    const text = value === null || value === undefined ? '' : String(value)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<json array>')
    try {
        const data = JSON.parse(input)
        if (!Array.isArray(data) || !data.length) return m.reply('❌ Expected a non-empty JSON array.')
        const keys = [...new Set(data.flatMap((row) => Object.keys(row)))]
        const csv = [keys.join(','), ...data.map((row) => keys.map((key) => escapeCell(row[key])).join(','))].join('\n')
        await m.reply(code(csv).slice(0, 3500))
    } catch (error) {
        await m.reply(`❌ Invalid JSON: ${error.message}`)
    }
}

handler.help = ['json2csv <json array>']
handler.tags = ['tools']
handler.command = /^(json2csv)$/i

export default handler
