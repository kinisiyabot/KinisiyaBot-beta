import { code, usage } from '../lib/kit.js'

const walk = (value, prefix = '') => {
    if (!value || typeof value !== 'object') return []
    return Object.entries(value).flatMap(([key, child]) => {
        const path = prefix ? `${prefix}.${key}` : key
        return [path, ...walk(child, path)]
    })
}

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<json>')
    try {
        const keys = walk(JSON.parse(input))
        await m.reply(keys.length ? code(keys.slice(0, 80).join('\n')) : 'No keys found.')
    } catch (error) {
        await m.reply(`❌ Invalid JSON: ${error.message}`)
    }
}

handler.help = ['jsonkeys <json>']
handler.tags = ['tools']
handler.command = /^(jsonkeys|jsonpaths)$/i

export default handler
