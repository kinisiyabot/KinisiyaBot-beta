import { hash, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    await m.reply(`#️⃣ *SHA-256*\n\`${hash('sha256', input)}\`\n\nSHA-1: \`${hash('sha1', input).slice(0, 20)}…\``)
}

handler.help = ['hashsha256 <text>']
handler.tags = ['tools']
handler.command = /^(hashsha256|sha256)$/i

export default handler
