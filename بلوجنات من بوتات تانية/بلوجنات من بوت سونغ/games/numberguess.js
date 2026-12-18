import { int } from '../lib/kit.js'

const handler = async (m, { args, conn }) => {
    conn.numberguess = conn.numberguess || {}
    const state = conn.numberguess[m.chat]

    if (!state) {
        conn.numberguess[m.chat] = { target: int(1, 100), tries: 0 }
        return m.reply('🔢 *GUESS THE NUMBER*\nI picked a number between 1 and 100.\n\nSend: .guess 42')
    }

    const guess = Number(args[0])
    if (!Number.isInteger(guess) || guess < 1 || guess > 100) return m.reply('❌ Send a whole number between 1 and 100: .guess 42')

    state.tries++
    const diff = Math.abs(guess - state.target)
    if (guess === state.target) {
        const tries = state.tries
        delete conn.numberguess[m.chat]
        return m.reply(`🎉 *Correct!* It was ${guess}, found in ${tries} ${tries === 1 ? 'try' : 'tries'}.`)
    }
    const hint = diff <= 3 ? '🔥 boiling' : diff <= 10 ? '🌡 warm' : diff <= 25 ? '❄️ cold' : '🧊 freezing'
    await m.reply(`${guess > state.target ? '⬇️ Too high' : '⬆️ Too low'} — ${hint}\nAttempt ${state.tries}`)
}

handler.help = ['guess [number]']
handler.tags = ['fun']
handler.command = /^(guess|numberguess)$/i

export default handler
