import { rand } from '../lib/kit.js'

const DARES = [
    'Send the 3rd photo in your gallery.',
    'Type your next 5 messages without using the letter "a".',
    'Voice-note the chorus of the last song you listened to.',
    'Text someone "I miss you" and screenshot the reply.',
    'Change your profile picture to the last emoji you used.',
    'Speak only in questions for the next 10 minutes.',
    'Send a selfie with the most serious face you can make.',
    'Write a 2-line poem about the person above you.',
    'Call a friend and say "the eagle has landed".',
    'Send your most used emoji 20 times in a row.',
]

const handler = async (m) => {
    await m.reply(`😈 *Dare*\n${rand(DARES)}`)
}

handler.help = ['dare']
handler.tags = ['fun']
handler.command = /^(dare)$/i

export default handler
