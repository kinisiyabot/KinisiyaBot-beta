import { rand } from '../lib/kit.js'

const REELS = ['🍒', '🍋', '🍇', '🔔', '⭐', '💎', '7️⃣']

const handler = async (m) => {
    const spin = [rand(REELS), rand(REELS), rand(REELS)]
    const triple = spin[0] === spin[1] && spin[1] === spin[2]
    const pair = !triple && (spin[0] === spin[1] || spin[1] === spin[2] || spin[0] === spin[2])
    const payout = triple ? (spin[0] === '7️⃣' ? 'x50' : 'x10') : pair ? 'x2' : 'nothing'
    await m.reply(`🎰 *SLOTS*\n\n┃ ${spin.join(' ┃ ')} ┃\n\n${triple ? '💥 JACKPOT!' : pair ? '✨ Two of a kind' : '😐 No luck'}\nPayout: ${payout}`)
}

handler.help = ['slots']
handler.tags = ['fun']
handler.command = /^(slots)$/i

export default handler
