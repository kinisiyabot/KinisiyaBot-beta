import { usage } from '../lib/kit.js'

const TABLE = Array.from({ length: 256 }, (_, i) => {
    let value = i
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    return value >>> 0
})

export const crc32 = (buffer) => {
    let crc = 0xffffffff
    for (const byte of buffer) crc = TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
    return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0')
}

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    await m.reply(`🧮 *CRC32*\n\`${crc32(Buffer.from(input))}\``)
}

handler.help = ['crc32 <text>']
handler.tags = ['tools']
handler.command = /^(crc32)$/i

export default handler
