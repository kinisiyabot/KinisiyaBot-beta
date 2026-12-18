import { usage } from '../lib/kit.js'

export const fib = (n) => {
    let [a, b] = [0n, 1n]
    for (let i = 0; i < n; i++) [a, b] = [b, a + b]
    return a
}

const handler = async (m, { args, usedPrefix, command }) => {
    const n = Number(args[0])
    if (!Number.isInteger(n) || n < 0 || n > 2000) return usage(m, usedPrefix, command, '<n 0-2000>')
    const value = String(fib(n))
    await m.reply(`🌀 *Fibonacci*\nF(${n}) = ${value.length > 900 ? value.slice(0, 900) + '…' : value}`)
}

handler.help = ['fib <n>']
handler.tags = ['tools']
handler.command = /^(fib|fibonacci)$/i

export default handler
