const handler = async (m) => {
    const now = new Date()
    try {
        const hijri = new Intl.DateTimeFormat('en-TN-u-ca-islamic-umalqura', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }).format(now)
        const gregorian = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full' }).format(now)
        await m.reply(`🌙 *Hijri date*\n${hijri}\n\n📅 ${gregorian}`)
    } catch {
        await m.reply('❌ This runtime has no Islamic calendar data.')
    }
}

handler.help = ['hijri']
handler.tags = ['tools']
handler.command = /^(hijri|hijridate)$/i

export default handler
