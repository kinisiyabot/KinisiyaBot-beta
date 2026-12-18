import { code, usage } from '../lib/kit.js'

const decode = (part) => JSON.parse(Buffer.from(part.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'))

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<token>')
    const parts = input.split('.')
    if (parts.length < 2) return m.reply('❌ That is not a JWT (expected header.payload.signature).')
    try {
        const header = decode(parts[0])
        const payload = decode(parts[1])
        const exp = payload.exp ? new Date(payload.exp * 1000).toISOString() : null
        await m.reply(
            `${code(JSON.stringify({ header, payload }, null, 2)).slice(0, 3000)}\n\n` +
                `• Algorithm: ${header.alg || 'unknown'}\n` +
                (exp ? `• Expires: ${exp} ${Date.now() > payload.exp * 1000 ? '(expired ⚠️)' : '(valid ✅)'}` : '• No exp claim')
        )
    } catch {
        await m.reply('❌ Could not decode that token.')
    }
}

handler.help = ['jwt <token>']
handler.tags = ['tools']
handler.command = /^(jwt|jwtdecode)$/i

export default handler
