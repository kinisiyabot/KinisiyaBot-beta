import { rand } from '../lib/kit.js'

const PROMPTS = [
    'never have I ever stayed awake until sunrise.',
    'never have I ever lied in a job interview.',
    'never have I ever eaten food that fell on the floor.',
    'never have I ever cried at a cartoon.',
    'never have I ever pretended to be sick.',
    'never have I ever stalked an ex online.',
    'never have I ever fallen asleep in class.',
    'never have I ever sent a message to the wrong person.',
    'never have I ever broken something and blamed the cat.',
    'never have I ever laughed at the worst possible moment.',
]

const handler = async (m) => {
    await m.reply(`🙈 *Never have I ever…*\n${rand(PROMPTS).replace(/^never have i ever /i, '')}\n\n_Type "I have" if you did._`)
}

handler.help = ['neverhave']
handler.tags = ['fun']
handler.command = /^(neverhave|nhie)$/i

export default handler
