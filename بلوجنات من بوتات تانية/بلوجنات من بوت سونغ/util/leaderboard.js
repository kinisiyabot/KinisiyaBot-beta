const handler = async (m) => {
    const users = global.db?.data?.users || {}
    const entries = Object.entries(users)
        .map(([jid, data]) => ({ jid, exp: Number(data?.exp) || 0, level: Number(data?.level) || 0 }))
        .sort((a, b) => b.exp - a.exp)
        .slice(0, 10)

    if (!entries.length) return m.reply('📊 No XP data yet. Chat and play games to earn some.')

    const medals = ['🥇', '🥈', '🥉']
    const lines = entries.map(
        (entry, i) => `${medals[i] || `${i + 1}.`} @${entry.jid.split('@')[0]} — ${entry.exp.toLocaleString('en-US')} XP (lvl ${entry.level})`
    )
    await m.reply(`🏆 *Leaderboard*\n${lines.join('\n')}`, null, { mentions: entries.map((entry) => entry.jid) })
}

handler.help = ['leaderboard']
handler.tags = ['tools']
handler.command = /^(leaderboard|top)$/i

export default handler
