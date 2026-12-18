import { int, rand, usage } from '../lib/kit.js'

const WORDS =
    'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(
        ' '
    )

const handler = async (m, { args, usedPrefix, command }) => {
    const count = Math.min(400, Math.max(1, Number(args[0]) || 40))
    const start = rand(WORDS)
    const output = [start]
    while (output.length < count) output.push(rand(WORDS))
    const text = output.join(' ')
    await m.reply(`📄 *Lorem (${count} words)*\n${text.charAt(0).toUpperCase() + text.slice(1)}.`)
}

handler.help = ['lorem [words]']
handler.tags = ['text']
handler.command = /^(lorem|ipsum)$/i

export default handler
