import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const [raw, from, to] = args
    if (!raw || !from || !to) return usage(m, usedPrefix, command, '<value> <fromBase> <toBase>')
    const fromBase = Number(from)
    const toBase = Number(to)
    if (fromBase < 2 || fromBase > 36 || toBase < 2 || toBase > 36) return m.reply('❌ Bases must be between 2 and 36.')
    const value = parseInt(String(raw), fromBase)
    if (!Number.isFinite(value)) return m.reply(`❌ "${raw}" is not valid in base ${fromBase}.`)
    await m.reply(`🔢 *Base conversion*\n${raw} (base ${fromBase}) → \`${value.toString(toBase).toUpperCase()}\` (base ${toBase})`)
}

handler.help = ['baseconvert <value> <from> <to>']
handler.tags = ['tools']
handler.command = /^(baseconvert|base)$/i

export default handler
