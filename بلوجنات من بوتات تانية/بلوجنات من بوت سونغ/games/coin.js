import { int } from '../lib/kit.js'

const handler = async (m, { args }) => {
    const count = Math.min(20, Math.max(1, Number(args[0]) || 1))
    const flips = Array.from({ length: count }, () => (int(0, 1) ? 'HEADS' : 'TAILS'))
    const heads = flips.filter((flip) => flip === 'HEADS').length
    await m.reply(`🪙 *Coin flip*\n${flips.join(', ')}${count > 1 ? `\n\nHeads: ${heads} · Tails: ${count - heads}` : ''}`)
}

handler.help = ['coin [count]']
handler.tags = ['fun']
handler.command = /^(coin|flip)$/i

export default handler
