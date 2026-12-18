import { code, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<json>')
    try {
        await m.reply(code(JSON.stringify(JSON.parse(input), null, 2)))
    } catch (error) {
        await m.reply(`❌ Invalid JSON: ${error.message}`)
    }
}

handler.help = ['jsonfmt <json>']
handler.tags = ['tools']
handler.command = /^(jsonfmt|jsonpretty)$/i

export default handler
