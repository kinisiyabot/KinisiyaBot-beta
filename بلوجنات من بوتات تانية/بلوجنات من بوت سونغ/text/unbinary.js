import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<binary>')
    const clean = input.replace(/[^01]/g, '')
    if (!clean.length || clean.length % 8) return m.reply('❌ Provide a multiple of 8 bits.')
    const bytes = clean.match(/.{8}/g).map((byte) => parseInt(byte, 2))
    await m.reply(`💻 *Decoded*\n${Buffer.from(bytes).toString('utf8')}`)
}

handler.help = ['unbinary <binary>']
handler.tags = ['text']
handler.command = /^(unbinary|frombin)$/i

export default handler
