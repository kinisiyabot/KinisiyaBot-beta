import { dayKey, int, rand } from '../lib/kit.js'

const COLORS = ['blue', 'green', 'gold', 'violet', 'coral', 'teal', 'amber', 'rose']

const handler = async (m) => {
    const seed = `${dayKey()}:${m.sender}`
    let hash = 0
    for (const char of seed) hash = (hash * 33 + char.charCodeAt(0)) % 1000003
    const numbers = []
    let state = hash
    while (numbers.length < 6) {
        state = (state * 1103515245 + 12345) % 2147483648
        const value = (state % 49) + 1
        if (!numbers.includes(value)) numbers.push(value)
    }
    await m.reply(`🍀 *Lucky today*\n• Numbers: ${numbers.join(', ')}\n• Colour: ${COLORS[hash % COLORS.length]}\n• Hour: ${String(int(8, 22)).padStart(2, '0')}:00\n• Mood tip: ${rand(['say less, listen more', 'start early', 'finish one thing', 'call an old friend', 'walk before deciding'])}`)
}

handler.help = ['lucky']
handler.tags = ['fun']
handler.command = /^(lucky)$/i

export default handler
