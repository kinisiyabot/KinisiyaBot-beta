const ZONES = [
    ['UTC', 'UTC'],
    ['Casablanca', 'Africa/Casablanca'],
    ['Paris', 'Europe/Paris'],
    ['Cairo', 'Africa/Cairo'],
    ['Riyadh', 'Asia/Riyadh'],
    ['Dubai', 'Asia/Dubai'],
    ['New York', 'America/New_York'],
    ['Tokyo', 'Asia/Tokyo'],
]

const handler = async (m) => {
    const lines = ZONES.map(([label, zone]) => {
        const time = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit' }).format(new Date())
        return `• ${label.padEnd(10)} ${time}`
    })
    await m.reply(`🌍 *World clock*\n${lines.join('\n')}`)
}

handler.help = ['worldclock']
handler.tags = ['tools']
handler.command = /^(worldclock|clocks)$/i

export default handler
