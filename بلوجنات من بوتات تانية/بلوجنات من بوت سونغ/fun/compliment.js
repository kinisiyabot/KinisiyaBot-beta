import { rand } from '../lib/kit.js'

const COMPLIMENTS = [
    'Your energy makes the chat better.',
    'You explain things in a way that actually makes sense.',
    'You are the kind of person who remembers small details about others.',
    'Your patience is seriously underrated.',
    'You make difficult things look easy.',
    'You have excellent taste in music, clearly.',
    'You ask the questions everyone else is afraid to ask.',
    'You are the calm in the group chat storm.',
    'Your humour is subtle and that is the best kind.',
    'You are doing better than you think.',
]

const handler = async (m) => {
    const target = m.mentionedJid?.[0] ? `@${m.mentionedJid[0].split('@')[0]}` : 'You'
    await m.reply(`${target} — ${rand(COMPLIMENTS)}`, null, { mentions: m.mentionedJid || [] })
}

handler.help = ['compliment [@user]']
handler.tags = ['fun']
handler.command = /^(compliment|praise)$/i

export default handler
