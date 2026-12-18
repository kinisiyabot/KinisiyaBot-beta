import { code, usage } from '../lib/kit.js'

const splitRow = (line) => line.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.slice(0, -1).map((cell) => cell.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"')) || []

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<csv with header>')
    const lines = input.split(/\r?\n/).filter((line) => line.trim())
    if (lines.length < 2) return m.reply('❌ Provide a header row and at least one data row.')
    const [header, ...rows] = lines
    const keys = splitRow(header)
    const data = rows.map((row) => Object.fromEntries(splitRow(row).map((cell, i) => [keys[i] || `col${i}`, cell])))
    await m.reply(code(JSON.stringify(data, null, 2)).slice(0, 3500))
}

handler.help = ['csv2json <csv>']
handler.tags = ['tools']
handler.command = /^(csv2json)$/i

export default handler
