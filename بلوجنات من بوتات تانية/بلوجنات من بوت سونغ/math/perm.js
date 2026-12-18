import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const [n, r] = args.map(Number)
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
        return usage(m, usedPrefix, command, '<n> <r>')
    }
    let result = 1n
    for (let i = 0; i < r; i++) result *= BigInt(n - i)
    await m.reply(`🔀 *Permutation*\nP(${n}, ${r}) = *${result}*`)
}

handler.help = ['perm <n> <r>']
handler.tags = ['tools']
handler.command = /^(perm|npr)$/i

export default handler
