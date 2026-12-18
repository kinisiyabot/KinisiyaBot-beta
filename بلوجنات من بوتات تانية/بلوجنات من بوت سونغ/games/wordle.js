import { rand } from '../lib/kit.js'

const WORDS = 'crane slate adieu audio house plant light stone brave cloud dream flame ghost heart juice knife lemon money night ocean party queen river sugar tiger uncle voice water youth zebra amber birch cedar delta ember frost grape honey ivory jolly karma lunar mango noble olive pearl quilt raven spice tulip urban vivid wheat'.split(' ')
const MAX_TRIES = 6

const feedback = (guess, target) => {
    const result = Array(5).fill('⬛')
    const rest = [...target]
    for (let i = 0; i < 5; i++) {
        if (guess[i] === target[i]) {
            result[i] = '🟩'
            rest[i] = null
        }
    }
    for (let i = 0; i < 5; i++) {
        if (result[i] === '🟩') continue
        const index = rest.indexOf(guess[i])
        if (index !== -1) {
            result[i] = '🟨'
            rest[index] = null
        }
    }
    return result.join('')
}

const handler = async (m, { args, conn }) => {
    conn.wordle = conn.wordle || {}
    const state = conn.wordle[m.chat]

    if (!state) {
        conn.wordle[m.chat] = { word: rand(WORDS), tries: [], started: Date.now() }
        return m.reply(`🟩 *WORDLE*\nGuess a 5-letter word. You have ${MAX_TRIES} tries.\n\nSend: .wordle crane\n\n🟩 right letter, right spot\n🟨 right letter, wrong spot\n⬛ not in the word`)
    }

    const guess = (args[0] || '').toLowerCase()
    if (!/^[a-z]{5}$/.test(guess)) return m.reply('❌ Send a 5-letter English word: .wordle crane')

    state.tries.push({ guess, result: feedback(guess, state.word) })
    const board = state.tries.map(({ guess: word, result }) => `${result}  ${word.toUpperCase()}`).join('\n')

    if (guess === state.word) {
        delete conn.wordle[m.chat]
        return m.reply(`${board}\n\n🎉 *Solved in ${state.tries.length}/${MAX_TRIES}!*`)
    }
    if (state.tries.length >= MAX_TRIES) {
        const word = state.word
        delete conn.wordle[m.chat]
        return m.reply(`${board}\n\n💀 Out of tries. The word was *${word.toUpperCase()}*.`)
    }
    await m.reply(`${board}\n\n${MAX_TRIES - state.tries.length} tries left.`)
}

handler.help = ['wordle [guess]']
handler.tags = ['fun']
handler.command = /^(wordle)$/i

export default handler
