import { usage } from '../lib/kit.js'

const KAABA = { lat: 21.4225, lon: 39.8262 }

export const qiblaBearing = (lat, lon) => {
    const rad = (deg) => (deg * Math.PI) / 180
    const dLon = rad(KAABA.lon - lon)
    const y = Math.sin(dLon)
    const x = Math.cos(rad(lat)) * Math.tan(rad(KAABA.lat)) - Math.sin(rad(lat)) * Math.cos(dLon)
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
}

const compass = (bearing) => {
    const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
    return points[Math.round(bearing / 45) % 8]
}

const handler = async (m, { args, usedPrefix, command }) => {
    const lat = Number(args[0] ?? 33.5731)
    const lon = Number(args[1] ?? -7.5898)
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return usage(m, usedPrefix, command, '[lat] [lon]')
    const bearing = qiblaBearing(lat, lon)
    await m.reply(`🧭 *Qibla direction*\n📍 ${lat}, ${lon}\n• Bearing: *${bearing.toFixed(1)}°* (${compass(bearing)})\n\nPoint your phone compass to ${bearing.toFixed(0)}° and face the Kaaba.`)
}

handler.help = ['qibla [lat] [lon]']
handler.tags = ['tools']
handler.command = /^(qibla)$/i

export default handler
