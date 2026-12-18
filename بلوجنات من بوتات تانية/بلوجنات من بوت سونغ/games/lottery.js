import { int, shuffle } from '../lib/kit.js'

const draw = () => shuffle(Array.from({ length: 49 }, (_, i) => i + 1)).slice(0, 6).sort((a, b) => a - b)

const handler = async (m, { args }) => {
    const picks = args.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 49)
    const result = draw()
    if (picks.length !== 6 || new Set(picks).size !== 6) {
        return m.reply(`🎟 *Lottery draw*\n${result.map((n) => String(n).padStart(2, '0')).join('  ')}\n\nTo check your ticket: .lottery 3 12 21 30 41 47`)
    }
    const hits = picks.filter((pick) => result.includes(pick)).length
    await m.reply(`🎟 *Lottery*\nDraw: ${result.map((n) => String(n).padStart(2, '0')).join('  ')}\nYours: ${picks.map((n) => String(n).padStart(2, '0')).join('  ')}\n\n${hits === 6 ? '💥 JACKPOT!' : `Matches: ${hits}/6`}`)
}

handler.help = ['lottery [6 numbers]']
handler.tags = ['fun']
handler.command = /^(lottery|lotto)$/i

export default handler
