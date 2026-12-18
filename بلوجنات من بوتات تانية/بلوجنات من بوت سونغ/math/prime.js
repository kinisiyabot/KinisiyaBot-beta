import { usage } from '../lib/kit.js'

export const isPrime = (n) => {
    if (!Number.isInteger(n) || n < 2) return false
    if (n % 2 === 0) return n === 2
    for (let i = 3; i * i <= n; i += 2) if (n % i === 0) return false
    return true
}

const handler = async (m, { args, usedPrefix, command }) => {
    const numbers = args.map(Number).filter((n) => Number.isFinite(n)).slice(0, 6)
    if (!numbers.length) return usage(m, usedPrefix, command, '<number> [more…]')
    const lines = numbers.map((n) => `${n} → ${isPrime(n) ? 'prime ✅' : 'not prime ❌'}`)
    await m.reply(`🔢 *Primality*\n${lines.join('\n')}`)
}

handler.help = ['prime <number>']
handler.tags = ['tools']
handler.command = /^(prime|isprime)$/i

export default handler
