import { rand, shuffle } from '../lib/kit.js'

const WORDS = [
    ['planet', 'space'], ['bicycle', 'transport'], ['hospital', 'places'], ['python', 'programming'],
    ['casablanca', 'cities'], ['mountain', 'nature'], ['sandwich', 'food'], ['umbrella', 'objects'],
    ['whistle', 'objects'], ['giraffe', 'animals'], ['compass', 'objects'], ['festival', 'events'],
]

const handler = async (m, { args, conn }) => {
    conn.scramble = conn.scramble || {}
    const state = conn.scramble[m.chat]

    if (!state) {
        const [word, category] = rand(WORDS)
        const scrambled = shuffle([...word]).join('')
        conn.scramble[m.chat] = { word, tries: 0 }
        return m.reply(`🔀 *SCRAMBLED WORD*\nCategory: ${category}\n\n\`${scrambled.toUpperCase()}\`\n\nSend your answer: .scramble planet`)
    }

    const guess = args.join(' ').toLowerCase().trim()
    if (!guess) return m.reply('❌ Send your answer: .scramble planet')
    state.tries++

    if (guess === state.word) {
        const tries = state.tries
        delete conn.scramble[m.chat]
        return m.reply(`🎉 *Correct!* The word was *${state.word}* (${tries} ${tries === 1 ? 'try' : 'tries'}).`)
    }
    if (state.tries >= 5) {
        const word = state.word
        delete conn.scramble[m.chat]
        return m.reply(`💀 Out of tries. The word was *${word}*.`)
    }
    await m.reply(`❌ Not it. ${5 - state.tries} tries left.`)
}

handler.help = ['scramble [answer]']
handler.tags = ['fun']
handler.command = /^(scramble)$/i

export default handler
