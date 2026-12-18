import { rand } from '../lib/kit.js'

const PAIRS = [
    ['never use social media again', 'never watch another movie'],
    ['always be 10 minutes late', 'always be 20 minutes early'],
    ['know how you die', 'know when you die'],
    ['have unlimited money', 'have unlimited time'],
    ['speak every language', 'play every instrument'],
    ['live without music', 'live without films'],
    ['be famous', 'be the richest unknown person'],
    ['never feel cold', 'never feel heat'],
    ['read minds', 'see the future'],
    ['lose your phone', 'lose your wallet'],
    ['eat only sweet food', 'eat only salty food'],
    ['have a rewind button', 'have a pause button'],
]

const handler = async (m) => {
    const [a, b] = rand(PAIRS)
    await m.reply(`🤔 *Would you rather…*\n\n🅰️ ${a}\n\n— or —\n\n🅱️ ${b}`)
}

handler.help = ['wouldyou']
handler.tags = ['fun']
handler.command = /^(wouldyou|wyr)$/i

export default handler
