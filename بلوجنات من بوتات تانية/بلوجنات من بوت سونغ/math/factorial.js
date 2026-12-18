import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const n = Number(args[0])
    if (!Number.isInteger(n) || n < 0 || n > 2000) return usage(m, usedPrefix, command, '<n 0-2000>')
    let result = 1n
    for (let i = 2n; i <= BigInt(n); i++) result *= i
    const text = String(result)
    await m.reply(`❗ *${n}!*\n${text.length > 900 ? text.slice(0, 900) + '…' : text}\n\n• Digits: ${text.length}`)
}

handler.help = ['factorial <n>']
handler.tags = ['tools']
handler.command = /^(factorial|fact)$/i

export default handler
