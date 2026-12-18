import { store, table } from '../lib/kit.js'

const handler = async (m, { args }) => {
    const polls = store('polls')
    const all = polls.read()
    const poll = all[m.chat]
    if (!poll) return m.reply('❌ No poll running. Create one: .poll Question | A | B')

    const index = Number(args[0]) - 1
    if (!Number.isInteger(index) || !poll.options[index]) return m.reply(`❌ Vote with a number 1-${poll.options.length}`)

    poll.votes = poll.votes.filter((vote) => vote.user !== m.sender)
    poll.votes.push({ user: m.sender, option: index })
    all[m.chat] = poll
    polls.write(all)

    const tally = poll.options.map((option, i) => [i + 1, option, poll.votes.filter((vote) => vote.option === i).length])
    await m.reply(`🗳 Voted: *${poll.options[index]}*\n\n${table(['#', 'Option', 'Votes'], tally)}`)
}

handler.help = ['vote <number>']
handler.tags = ['tools']
handler.command = /^(vote)$/i

export default handler
