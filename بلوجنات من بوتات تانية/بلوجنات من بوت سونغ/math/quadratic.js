import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const [a, b, c] = args.map(Number)
    if (![a, b, c].every(Number.isFinite) || a === 0) return usage(m, usedPrefix, command, '<a> <b> <c>  (ax²+bx+c=0, a≠0)')
    const delta = b * b - 4 * a * c
    let roots
    if (delta > 0) {
        const root = Math.sqrt(delta)
        roots = `x₁ = ${((-b + root) / (2 * a)).toFixed(4)}\nx₂ = ${((-b - root) / (2 * a)).toFixed(4)}`
    } else if (delta === 0) {
        roots = `x = ${(-b / (2 * a)).toFixed(4)} (double root)`
    } else {
        const real = (-b / (2 * a)).toFixed(4)
        const imaginary = (Math.sqrt(-delta) / (2 * a)).toFixed(4)
        roots = `x₁ = ${real} + ${imaginary}i\nx₂ = ${real} − ${imaginary}i`
    }
    await m.reply(`📐 *Quadratic: ${a}x² + ${b}x + ${c} = 0*\n• Δ = ${delta}\n${roots}`)
}

handler.help = ['quadratic <a> <b> <c>']
handler.tags = ['tools']
handler.command = /^(quadratic|quad)$/i

export default handler
