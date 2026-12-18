import { dayKey, rand } from '../lib/kit.js'

const AFFIRMATIONS = [
    'You are allowed to take up space.',
    'Progress beats perfection, every single time.',
    'You have survived every bad day so far.',
    'Your pace is the right pace.',
    'Rest is part of the work.',
    'You are more than your productivity.',
    'Small steps still move you forward.',
    'You can begin again at any hour.',
    'Your kindness is not weakness.',
    'Today you only need to do the next right thing.',
]

const handler = async (m) => {
    const seed = `${dayKey()}:${m.sender}`
    let hash = 0
    for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) % 100000
    await m.reply(`🌤 *Affirmation of the day*\n${AFFIRMATIONS[hash % AFFIRMATIONS.length]}`)
}

handler.help = ['affirmation']
handler.tags = ['fun']
handler.command = /^(affirmation|affirm)$/i

export default handler
