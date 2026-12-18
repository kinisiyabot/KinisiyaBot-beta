import { usage } from '../lib/kit.js'

const TABLE = {
    a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---',
    k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-',
    u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---',
    3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
}

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    const out = [...input.toLowerCase()]
        .map((char) => (char === ' ' ? '/' : TABLE[char] || ''))
        .filter(Boolean)
        .join(' ')
    await m.reply(`📡 *Morse*\n${out}`)
}

handler.help = ['morse <text>']
handler.tags = ['text']
handler.command = /^(morse)$/i

export default handler
