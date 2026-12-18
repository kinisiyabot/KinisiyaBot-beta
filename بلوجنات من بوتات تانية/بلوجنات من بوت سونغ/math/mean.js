import { fmt, usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const numbers = args.map((value) => Number(value)).filter(Number.isFinite)
    if (numbers.length < 2) return usage(m, usedPrefix, command, '<n1> <n2> [n3…]')
    const sorted = [...numbers].sort((a, b) => a - b)
    const sum = numbers.reduce((acc, n) => acc + n, 0)
    const mean = sum / numbers.length
    const median = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
    const variance = numbers.reduce((acc, n) => acc + (n - mean) ** 2, 0) / numbers.length
    await m.reply(
        `📊 *Statistics (${numbers.length} values)*\n• Sum: ${fmt(sum)}\n• Mean: ${fmt(mean)}\n• Median: ${fmt(median)}\n• Min / Max: ${sorted[0]} / ${sorted.at(-1)}\n• Std dev: ${fmt(Math.sqrt(variance))}`
    )
}

handler.help = ['mean <n1> <n2> …']
handler.tags = ['tools']
handler.command = /^(mean|average)$/i

export default handler
