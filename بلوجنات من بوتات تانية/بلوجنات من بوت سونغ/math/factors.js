import { usage } from '../lib/kit.js'

export const factorize = (n) => {
    const factors = []
    let rest = Math.abs(Math.trunc(n))
    for (let divisor = 2; divisor * divisor <= rest; divisor++) {
        while (rest % divisor === 0) {
            factors.push(divisor)
            rest /= divisor
        }
    }
    if (rest > 1) factors.push(rest)
    return factors
}

const handler = async (m, { args, usedPrefix, command }) => {
    const value = Number(args[0])
    if (!Number.isInteger(value) || value < 2) return usage(m, usedPrefix, command, '<integer ≥ 2>')
    const factors = factorize(value)
    const divisors = []
    for (let i = 1; i <= Math.sqrt(value); i++) {
        if (value % i === 0) {
            divisors.push(i)
            if (i !== value / i) divisors.push(value / i)
        }
    }
    divisors.sort((a, b) => a - b)
    const groups = factors.reduce((acc, f) => ((acc[f] = (acc[f] || 0) + 1), acc), {})
    const notation = Object.entries(groups).map(([base, power]) => (power > 1 ? `${base}^${power}` : base)).join(' × ')
    await m.reply(`🧮 *Factors of ${value}*\n• Prime: ${notation}\n• Divisors (${divisors.length}): ${divisors.slice(0, 24).join(', ')}${divisors.length > 24 ? '…' : ''}`)
}

handler.help = ['factors <number>']
handler.tags = ['tools']
handler.command = /^(factors|factorize)$/i

export default handler
