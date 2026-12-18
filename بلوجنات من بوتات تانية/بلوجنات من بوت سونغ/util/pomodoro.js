import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const focus = Math.min(90, Math.max(1, Number(args[0]) || 25))
    const rest = Math.min(30, Math.max(1, Number(args[1]) || 5))

    await m.reply(`🍅 *Pomodoro started*\n• Focus: ${focus} min\n• Break: ${rest} min\n\nClose the chat and work.`)
    setTimeout(async () => {
        try {
            await m.reply(`🍅 *Focus finished* — take a ${rest}-minute break.`)
        } catch {}
    }, focus * 60000)
}

handler.help = ['pomodoro [focusMin] [breakMin]']
handler.tags = ['tools']
handler.command = /^(pomodoro|focus)$/i

export default handler
