import { rand } from '../lib/kit.js'

const FORTUNES = [
    'A small decision this week changes the whole month.',
    'Someone is quietly rooting for you.',
    'The answer you need is in the question you keep avoiding.',
    'An old contact brings new news.',
    'You will finish something you started long ago.',
    'A short walk will solve a long problem.',
    'Say yes once and see what happens.',
    'The money you are looking for is already yours, just unclaimed.',
    'Your patience is about to pay off.',
    'A message you send today will matter more than you think.',
]

const handler = async (m) => {
    await m.reply(`🥠 *Fortune*\n${rand(FORTUNES)}`)
}

handler.help = ['fortune']
handler.tags = ['fun']
handler.command = /^(fortune|cookie)$/i

export default handler
