import { usage } from '../lib/kit.js'

export const slugify = (text) =>
    String(text)
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    const slug = slugify(input)
    await m.reply(`🔗 *Slug*\n${slug}\n\n• Length: ${slug.length}\n• Words: ${slug.split('-').length}`)
}

handler.help = ['slug <text>']
handler.tags = ['text']
handler.command = /^(slug|slugify)$/i

export default handler
