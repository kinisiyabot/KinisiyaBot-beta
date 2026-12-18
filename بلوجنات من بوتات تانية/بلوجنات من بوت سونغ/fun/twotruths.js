const handler = async (m) => {
    await m.reply(
        '🕵️ *Two truths and a lie*\n\nSend three statements about yourself in one message, then ask the group to guess the lie.\n\nExample:\n1. I have met a famous footballer.\n2. I can juggle.\n3. I have never broken a bone.'
    )
}

handler.help = ['twotruths']
handler.tags = ['fun']
handler.command = /^(twotruths|2truths)$/i

export default handler
