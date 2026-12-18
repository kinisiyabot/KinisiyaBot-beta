import { usage } from '../lib/kit.js'

const TABLE = Object.fromEntries(
    Object.entries({
        a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---',
        k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-',
        u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---',
        3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
    }).map(([letter, code]) => [code, letter])
)

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<morse>')
    const out = input
        .split(/\s+/)
        .map((chunk) => (chunk === '/' ? ' ' : TABLE[chunk] || '?'))
        .join('')
    await m.reply(`📡 *Decoded*\n${out}`)
}

handler.help = ['unmorse <morse>']
handler.tags = ['text']
handler.command = /^(unmorse)$/i

export default handler
