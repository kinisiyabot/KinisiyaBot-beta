const handler = async (m) => {
    const now = Date.now()
    await m.reply(`⏱ *Timestamp*\n• Seconds: ${Math.floor(now / 1000)}\n• Milliseconds: ${now}\n• ISO: ${new Date(now).toISOString()}`)
}

handler.help = ['timestamp']
handler.tags = ['tools']
handler.command = /^(timestamp|now)$/i

export default handler
