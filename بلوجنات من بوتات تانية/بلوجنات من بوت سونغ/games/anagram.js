import { rand, shuffle } from '../lib/kit.js'

const PLACES = ['tokyo', 'paris', 'cairo', 'dubai', 'madrid', 'berlin', 'ottawa', 'nairobi', 'lisbon', 'vienna', 'doha', 'rabat']

const handler = async (m, { args, conn }) => {
    conn.anagram = conn.anagram || {}
    const state = conn.anagram[m.chat]

    if (!state) {
        const place = rand(PLACES)
        conn.anagram[m.chat] = { place, tries: 0 }
        return m.reply(`🧩 *ANAGRAM (capital cities)*\n\n\`${shuffle([...place.toUpperCase()]).join('')}\`\n\nSend: .anagram tokyo`)
    }

    const guess = args.join(' ').toLowerCase().trim()
    if (!guess) return m.reply('❌ Send your guess: .anagram tokyo')
    state.tries++

    if (guess === state.place) {
        const tries = state.tries
        delete conn.anagram[m.chat]
        return m.reply(`🎉 *Correct!* It was *${state.place}* (${tries} ${tries === 1 ? 'try' : 'tries'}).`)
    }
    if (state.tries >= 4) {
        const place = state.place
        delete conn.anagram[m.chat]
        return m.reply(`💀 The answer was *${place}*.`)
    }
    await m.reply(`❌ Nope. ${4 - state.tries} tries left.`)
}

handler.help = ['anagram [answer]']
handler.tags = ['fun']
handler.command = /^(anagram)$/i

export default handler
