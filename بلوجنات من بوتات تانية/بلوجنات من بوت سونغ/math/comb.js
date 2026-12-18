import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const [n, r] = args.map(Number)
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
        return usage(m, usedPrefix, command, '<n> <r>')
    }
    let result = 1n
    for (let i = 1; i <= r; i++) result = (result * BigInt(n - r + i)) / BigInt(i)
    await m.reply(`🎲 *Combination*\nC(${n}, ${r}) = *${result}*`)
}

handler.help = ['comb <n> <r>']
handler.tags = ['tools']
handler.command = /^(comb|ncr)$/i

export default handler
