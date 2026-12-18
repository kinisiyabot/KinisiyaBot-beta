const handler = async (m) => {
    const today = new Date()
    let hijriMonth = null
    let hijriDay = null
    try {
        const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', day: 'numeric' }).formatToParts(today)
        hijriMonth = Number(parts.find((part) => part.type === 'month')?.value)
        hijriDay = Number(parts.find((part) => part.type === 'day')?.value)
    } catch {}

    if (hijriMonth === 9) {
        return m.reply(`🌙 *Ramadan Mubarak!*\nToday is day ${hijriDay} of Ramadan.\n\n• Suhoor ends at Fajr\n• Iftar at Maghrib\nUse .prayer for your local times.`)
    }

    const daysToRamadan = hijriMonth && hijriMonth < 9 ? (9 - hijriMonth) * 30 - (hijriDay || 1) : hijriMonth ? (12 - hijriMonth + 9) * 30 : null
    await m.reply(
        `🌙 *Ramadan*\n• Today (Hijri): ${hijriDay || '?'}/${hijriMonth || '?'}\n` +
            (daysToRamadan ? `• Approx. days until Ramadan: ${daysToRamadan}\n` : '') +
            '\nReminder: use .prayer <lat> <lon> <tz> for Fajr and Maghrib times.'
    )
}

handler.help = ['ramadan']
handler.tags = ['tools']
handler.command = /^(ramadan)$/i

export default handler
