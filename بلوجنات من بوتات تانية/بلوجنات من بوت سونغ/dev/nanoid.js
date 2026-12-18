import crypto from 'crypto'

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'

const handler = async (m, { args }) => {
    const size = Math.min(64, Math.max(4, Number(args[0]) || 21))
    const bytes = crypto.randomBytes(size)
    const id = [...bytes].map((byte) => ALPHABET[byte % ALPHABET.length]).join('')
    await m.reply(`🆔 *NanoID (${size})*\n${id}`)
}

handler.help = ['nanoid [size]']
handler.tags = ['tools']
handler.command = /^(nanoid)$/i

export default handler
