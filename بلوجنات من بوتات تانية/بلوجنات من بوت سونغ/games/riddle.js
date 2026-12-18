import { rand } from '../lib/kit.js'

const RIDDLES = [
    { q: 'I speak without a mouth and hear without ears. What am I?', a: 'echo' },
    { q: 'The more you take, the more you leave behind. What are they?', a: 'footsteps' },
    { q: 'I have keys but no locks. What am I?', a: 'piano' },
    { q: 'What gets wetter the more it dries?', a: 'towel' },
    { q: 'I am always in front of you but can never be seen. What am I?', a: 'future' },
    { q: 'What has a head and a tail but no body?', a: 'coin' },
    { q: 'What can travel around the world while staying in a corner?', a: 'stamp' },
    { q: 'What has many teeth but cannot bite?', a: 'comb' },
    { q: 'I shrink when I get older. What am I?', a: 'candle' },
    { q: 'What belongs to you but others use it more?', a: 'name' },
]

const handler = async (m, { args, conn }) => {
    conn.riddle = conn.riddle || {}
    const state = conn.riddle[m.chat]

    if (!state) {
        const item = rand(RIDDLES)
        conn.riddle[m.chat] = { ...item, tries: 0 }
        return m.reply(`🧠 *RIDDLE*\n${item.q}\n\nSend: .riddle echo`)
    }

    const guess = args.join(' ').toLowerCase().trim()
    if (!guess) return m.reply('❌ Send your answer: .riddle echo')
    state.tries++

    if (guess.includes(state.a)) {
        delete conn.riddle[m.chat]
        return m.reply(`✅ *Correct!* It was *${state.a}*.`)
    }
    if (state.tries >= 3) {
        const answer = state.a
        delete conn.riddle[m.chat]
        return m.reply(`❌ The answer was *${answer}*.`)
    }
    await m.reply(`❌ Not it. ${3 - state.tries} tries left.`)
}

handler.help = ['riddle [answer]']
handler.tags = ['fun']
handler.command = /^(riddle)$/i

export default handler
