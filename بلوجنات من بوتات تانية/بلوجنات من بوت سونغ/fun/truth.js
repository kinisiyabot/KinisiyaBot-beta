import { rand } from '../lib/kit.js'

const TRUTHS = [
    'What is the last lie you told?',
    'What is your most embarrassing habit?',
    'Who was your first crush?',
    'What is the biggest risk you have ever taken?',
    'What do you pretend to enjoy but actually hate?',
    'What is one thing you would never share online?',
    'What is the last thing you searched on your phone?',
    'Which of your friends would you trust with a secret?',
    'What is a compliment you gave that you did not mean?',
    'What is the pettiest reason you stopped talking to someone?',
]

const handler = async (m) => {
    await m.reply(`🫣 *Truth*\n${rand(TRUTHS)}`)
}

handler.help = ['truth']
handler.tags = ['fun']
handler.command = /^(truth)$/i

export default handler
