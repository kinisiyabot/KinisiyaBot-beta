import { usage } from '../lib/kit.js'

const rad = (deg) => (deg * Math.PI) / 180
const deg = (r) => (r * 180) / Math.PI

const julianDay = (year, month, day) => {
    if (month <= 2) {
        year -= 1
        month += 12
    }
    const a = Math.floor(year / 100)
    const b = 2 - a + Math.floor(a / 4)
    return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + b - 1524.5
}

const sunPosition = (jd) => {
    const d = jd - 2451545.0
    const g = 357.529 + 0.98560028 * d
    const q = 280.459 + 0.98564736 * d
    const l = q + 1.915 * Math.sin(rad(g)) + 0.02 * Math.sin(rad(2 * g))
    const e = 23.439 - 0.00000036 * d
    const ra = deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(l)), Math.cos(rad(l)))) / 15
    const dec = deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(l))))
    return { dec, eqt: q / 15 - ((ra + 24) % 24) }
}

const hourAngle = (angle, lat, dec) => {
    const cosH = (Math.sin(rad(angle)) - Math.sin(rad(lat)) * Math.sin(rad(dec))) / (Math.cos(rad(lat)) * Math.cos(rad(dec)))
    if (cosH > 1 || cosH < -1) return null
    return deg(Math.acos(cosH)) / 15
}

export const prayerTimes = ({ lat, lon, tz, date = new Date() }) => {
    const jd = julianDay(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
    const { dec, eqt } = sunPosition(jd)
    const noon = 12 - eqt + tz - lon / 15
    const asrAngle = deg(Math.atan(1 / (1 + Math.tan(rad(Math.abs(lat - dec))))))
    const fajr = noon - hourAngle(18, lat, dec)
    const sunrise = noon - hourAngle(0.833, lat, dec)
    const asr = noon + hourAngle(asrAngle, lat, dec)
    const maghrib = noon + hourAngle(0.833, lat, dec)
    const isha = noon + hourAngle(18, lat, dec)
    return { fajr, sunrise, dhuhr: noon, asr, maghrib, isha }
}

const clock = (hours) => {
    if (hours === null || !Number.isFinite(hours)) return '—'
    const total = Math.round((((hours % 24) + 24) % 24) * 60)
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

const handler = async (m, { args, usedPrefix, command }) => {
    const lat = Number(args[0] ?? 33.5731)
    const lon = Number(args[1] ?? -7.5898)
    const tz = Number(args[2] ?? 1)
    if (![lat, lon, tz].every(Number.isFinite)) return usage(m, usedPrefix, command, '[lat] [lon] [tz]')
    const times = prayerTimes({ lat, lon, tz })
    await m.reply(
        `🕌 *Prayer times (approx.)*\n📍 ${lat}, ${lon} (UTC${tz >= 0 ? '+' : ''}${tz})\n\n` +
            `• Fajr: ${clock(times.fajr)}\n• Sunrise: ${clock(times.sunrise)}\n• Dhuhr: ${clock(times.dhuhr)}\n` +
            `• Asr: ${clock(times.asr)}\n• Maghrib: ${clock(times.maghrib)}\n• Isha: ${clock(times.isha)}\n\n_Calculated locally (18°/18°). Verify with your local mosque._`
    )
}

handler.help = ['prayer [lat] [lon] [tz]']
handler.tags = ['tools']
handler.command = /^(prayer|salat)$/i

export default handler
