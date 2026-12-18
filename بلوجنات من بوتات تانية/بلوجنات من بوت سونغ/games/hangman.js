import { rand } from '../lib/kit.js'

const WORDS = [
    ['javascript', 'a programming language'],
    ['morocco', 'a north african country'],
    ['guitar', 'a musical instrument'],
    ['volcano', 'a mountain that erupts'],
    ['penguin', 'a flightless bird'],
    ['satellite', 'orbits a planet'],
    ['chocolate', 'a sweet treat'],
    ['pyramid', 'an ancient structure'],
    ['keyboard', 'you type on it'],
    ['elephant', 'the largest land animal'],
]
const MAX_WRONG = 6

const render = (state) => state.word.split('').map((letter) => (state.found.has(letter) ? letter : '_')).join(' ')

const handler = async (m, { args, conn }) => {
    conn.hangman = conn.hangman || {}
    const state = conn.hangman[m.chat]

    if (!state) {
        const [word, hint] = rand(WORDS)
        conn.hangman[m.chat] = { word, hint, found: new Set(), wrong: new Set() }
        return m.reply(`🪢 *HANGMAN*\nHint: ${hint}\n\n${render(conn.hangman[m.chat])}\n\nSend one letter: .hangman a`)
    }

    const letter = (args[0] || '').toLowerCase()
    if (!/^[a-z]$/.test(letter)) return m.reply('❌ Send a single letter: .hangman a')
    if (state.found.has(letter) || state.wrong.has(letter)) return m.reply('⚠️ You already tried that letter.')

    if (state.word.includes(letter)) state.found.add(letter)
    else state.wrong.add(letter)

    const progress = render(state)
    const wrongLeft = MAX_WRONG - state.wrong.size

    if (!progress.includes('_')) {
        delete conn.hangman[m.chat]
        return m.reply(`🎉 *You won!* The word was *${state.word}*.`)
    }
    if (wrongLeft <= 0) {
        const word = state.word
        delete conn.hangman[m.chat]
        return m.reply(`💀 *Game over.* The word was *${word}*.\nWrong letters: ${[...state.wrong].join(', ')}`)
    }
    await m.reply(`${progress}\n\n❌ Wrong: ${[...state.wrong].join(', ') || '—'}\n❤️ Lives left: ${wrongLeft}`)
}

handler.help = ['hangman [letter]']
handler.tags = ['fun']
handler.command = /^(hangman)$/i

export default handler
