import { rand, usage } from '../lib/kit.js'

const ANSWERS = [
    'It is certain.', 'Without a doubt.', 'Yes, definitely.', 'Most likely.', 'Yes.',
    'Reply hazy, try again.', 'Ask again later.', 'Cannot predict now.', 'Concentrate and ask again.',
    "Don't count on it.", 'My reply is no.', 'Very doubtful.', 'Outlook not so good.',
]

const handler = async (m, { args, usedPrefix, command }) => {
    const question = args.join(' ').trim()
    if (!question) return usage(m, usedPrefix, command, '<question>')
    await m.reply(`🎱 *Question:* ${question}\n*Answer:* ${rand(ANSWERS)}`)
}

handler.help = ['eightball <question>']
handler.tags = ['fun']
handler.command = /^(eightball|8ball)$/i

export default handler
