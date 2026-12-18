import { store, table } from '../lib/kit.js'

const handler = async (m, { args }) => {
    const polls = store('polls')
    const all = polls.read()

    if ((args[0] || '').toLowerCase() === 'close') {
        const poll = all[m.chat]
        if (!poll) return m.reply('❌ No poll running.')
        delete all[m.chat]
        polls.write(all)
        return m.reply(`📊 *Poll closed*\n${poll.question}\n\n${table(['#', 'Option', 'Votes'], poll.options.map((option, i) => [i + 1, option, poll.votes.filter((vote) => vote === i).length]))}`)
    }

    const question = args.join(' ').trim()
    if (!question.includes('|')) return m.reply('Usage: .poll <question> | option 1 | option 2 | …')
    const [title, ...options] = question.split('|').map((part) => part.trim()).filter(Boolean)
    if (options.length < 2) return m.reply('❌ Provide at least two options separated by |')

    all[m.chat] = { question: title, options, votes: [] }
    polls.write(all)
    await m.reply(`📊 *Poll*\n${title}\n\n${options.map((option, i) => `${i + 1}. ${option}`).join('\n')}\n\nVote: .vote <number>`)
}

handler.help = ['poll <question> | <option> | <option>']
handler.tags = ['tools']
handler.command = /^(poll)$/i

export default handler
