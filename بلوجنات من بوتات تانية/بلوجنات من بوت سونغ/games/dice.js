import { int } from '../lib/kit.js'

const handler = async (m, { args }) => {
    const match = /^(\d{1,2})?d(\d{1,3})$/i.exec(args[0] || 'd6')
    const count = Math.min(20, Math.max(1, Number(match?.[1]) || 1))
    const sides = Math.min(100, Math.max(2, Number(match?.[2]) || 6))
    const rolls = Array.from({ length: count }, () => int(1, sides))
    const total = rolls.reduce((sum, value) => sum + value, 0)
    await m.reply(`🎲 *${count}d${sides}*\n${rolls.join(' + ')}${count > 1 ? ` = *${total}*` : ''}`)
}

handler.help = ['dice [NdS]']
handler.tags = ['fun']
handler.command = /^(dice|roll)$/i

export default handler
