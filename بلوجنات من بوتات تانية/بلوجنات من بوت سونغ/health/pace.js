import { usage } from '../lib/kit.js'

const handler = async (m, { args, usedPrefix, command }) => {
    const km = Number(args[0])
    const minutes = Number(args[1])
    if (!Number.isFinite(km) || !Number.isFinite(minutes) || km <= 0 || minutes <= 0) {
        return usage(m, usedPrefix, command, '<km> <minutes>')
    }
    const pace = minutes / km
    const paceMin = Math.floor(pace)
    const paceSec = Math.round((pace - paceMin) * 60)
    const speed = km / (minutes / 60)
    const finish = { '5k': pace * 5, '10k': pace * 10, half: pace * 21.0975, full: pace * 42.195 }
    const fmtTime = (value) => `${Math.floor(value)}h ${String(Math.round((value % 1) * 60)).padStart(2, '0')}m`
    await m.reply(
        `🏅 *Pace*\n• ${paceMin}:${String(paceSec).padStart(2, '0')} min/km\n• Speed: ${speed.toFixed(2)} km/h\n\n• 5K: ${fmtTime(finish['5k'])}\n• 10K: ${fmtTime(finish['10k'])}\n• Half: ${fmtTime(finish.half)}\n• Marathon: ${fmtTime(finish.full)}`
    )
}

handler.help = ['pace <km> <minutes>']
handler.tags = ['tools']
handler.command = /^(pace|runningpace)$/i

export default handler
