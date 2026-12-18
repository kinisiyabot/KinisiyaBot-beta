import crypto from 'crypto'

const handler = async (m, { args }) => {
    const count = Math.min(10, Math.max(1, Number(args[0]) || 1))
    const list = Array.from({ length: count }, () => crypto.randomUUID())
    await m.reply(`🆔 *UUID${count > 1 ? 's' : ''}*\n${list.join('\n')}`)
}

handler.help = ['uuid [count]']
handler.tags = ['tools']
handler.command = /^(uuid|uuidgen)$/i

export default handler
