import crypto from 'crypto'

const SETS = {
    lower: 'abcdefghijklmnopqrstuvwxyz',
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    digits: '0123456789',
    symbols: '!@#$%^&*()-_=+[]{};:,.?/',
}

const handler = async (m, { args }) => {
    const length = Math.min(64, Math.max(8, Number(args[0]) || 16))
    const pool = SETS.lower + SETS.upper + SETS.digits + SETS.symbols
    const bytes = crypto.randomBytes(length)
    const password = [...bytes].map((byte) => pool[byte % pool.length]).join('')
    const classes = Object.values(SETS).filter((set) => [...password].some((char) => set.includes(char))).length
    const strength = ['very weak', 'weak', 'fair', 'strong', 'very strong'][classes - 1] || 'weak'
    await m.reply(`🔑 *Password (${length})*\n\`${password}\`\n\n• Strength: ${strength}\n• Character classes: ${classes}/4`)
}

handler.help = ['passgen [length]']
handler.tags = ['tools']
handler.command = /^(passgen|password)$/i

export default handler
