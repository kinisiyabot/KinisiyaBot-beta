import { rand } from '../lib/kit.js'

const QUESTIONS = [
    { q: 'Which planet is known as the Red Planet?', a: 'mars' },
    { q: 'How many continents are there?', a: '7' },
    { q: 'What is the largest ocean?', a: 'pacific' },
    { q: 'Who wrote Romeo and Juliet?', a: 'shakespeare' },
    { q: 'What gas do plants absorb?', a: 'carbon dioxide' },
    { q: 'What is the capital of Japan?', a: 'tokyo' },
    { q: 'How many sides does a hexagon have?', a: '6' },
    { q: 'What is the fastest land animal?', a: 'cheetah' },
    { q: 'What is H2O commonly called?', a: 'water' },
    { q: 'Which country invented paper?', a: 'china' },
    { q: 'How many minutes are in a full day?', a: '1440' },
    { q: 'What is the smallest prime number?', a: '2' },
]

const handler = async (m, { args, conn }) => {
    conn.quiz = conn.quiz || {}
    const state = conn.quiz[m.chat]

    if (!state) {
        const item = rand(QUESTIONS)
        conn.quiz[m.chat] = { ...item, tries: 0 }
        return m.reply(`❓ *QUIZ*\n${item.q}\n\nSend: .quiz <answer>`)
    }

    const guess = args.join(' ').toLowerCase().trim()
    if (!guess) return m.reply('❌ Send your answer: .quiz <answer>')
    state.tries++

    if (guess.includes(state.a) || state.a.includes(guess)) {
        delete conn.quiz[m.chat]
        return m.reply(`✅ *Correct!* ${state.a}`)
    }
    if (state.tries >= 3) {
        const answer = state.a
        delete conn.quiz[m.chat]
        return m.reply(`❌ The answer was *${answer}*.`)
    }
    await m.reply(`❌ Not quite. ${3 - state.tries} tries left.`)
}

handler.help = ['quiz [answer]']
handler.tags = ['fun']
handler.command = /^(quiz)$/i

export default handler
