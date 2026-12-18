import { usage } from '../lib/kit.js'

const PHRASES = {
    a: 'always arrives with a story', b: 'brings the best snacks', c: 'can fix anything',
    d: 'dances like nobody watches', e: 'everyone listens when they speak', f: 'finds joy in small things',
    g: 'gives without counting', h: 'has the warmest laugh', i: 'is impossible to ignore',
    j: 'jokes at exactly the right time', k: 'keeps every promise', l: 'loves loudly',
    m: 'makes ordinary days better', n: 'never runs out of ideas', o: 'opens doors for others',
    p: 'plans the best surprises', q: 'questions everything politely', r: 'remembers every birthday',
    s: 'shows up on time', t: 'tells the truth kindly', u: 'understands without asking',
    v: 'values honest people', w: 'wins quietly', x: 'x-rays every bad excuse', y: 'yearns for adventure',
    z: 'zero drama, all heart',
}

const handler = async (m, { args, usedPrefix, command }) => {
    const word = args[0]
    if (!word) return usage(m, usedPrefix, command, '<word>')
    const lines = [...word.toLowerCase()]
        .filter((char) => /[a-z]/.test(char))
        .map((char) => `${char.toUpperCase()} — ${PHRASES[char]}`)
    await m.reply(`✨ *Acrostic: ${word.toUpperCase()}*\n${lines.join('\n')}`)
}

handler.help = ['acrostic <word>']
handler.tags = ['fun']
handler.command = /^(acrostic)$/i

export default handler
