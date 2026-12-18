import { words, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    const parts = input.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean)
    const camel = parts.map((part, i) => (i === 0 ? part.toLowerCase() : part[0].toUpperCase() + part.slice(1).toLowerCase())).join('')
    await m.reply(`🐫 *camelCase*\n${camel}`)
}

handler.help = ['camelcase <text>']
handler.tags = ['text']
handler.command = /^(camelcase|camel)$/i

export default handler
