import { hash, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    await m.reply(`#️⃣ *MD5*\n\`${hash('md5', input)}\``)
}

handler.help = ['hashmd5 <text>']
handler.tags = ['tools']
handler.command = /^(hashmd5|md5)$/i

export default handler
