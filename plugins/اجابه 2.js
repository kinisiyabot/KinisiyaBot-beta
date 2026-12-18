import similarity from 'similarity'

const threshold = 0.72
// بلا اقتباس ما نعتبرو الرسالة محاولة إلا إلا قربات من الجواب،
// وإلا كل رسالة فـ الشات كانت غادي تردّ "الاجابه خلط".
const guessThreshold = 0.45

let handler = m => m

handler.before = async function (m) {
    const id = m.chat
    const game = this.tekateki?.[id]
    if (!game || !m.text || m.fromMe) return !0

    const answer = String(m.text).toLowerCase().trim()
    if (!answer || /^[#!./-]/.test(answer)) return !0

    const expected = String(game[1]?.response || '').toLowerCase().trim()
    if (!expected) return !0

    const score = similarity(answer, expected)
    const isReply = Boolean(m.quoted?.fromMe && m.quoted.id === game[0]?.id)
    if (!isReply && score < guessThreshold) return !0

    if (answer === expected) {
        if (global.db?.data?.users?.[m.sender]) global.db.data.users[m.sender].exp += game[2]
        await m.reply(`*❍━━━══━━❪🫦❫━━══━━━❍*\n*｢🍬｣⇇الاجابه صحيحه يلا جرب تاني*\n*｢🍭｣⇇النقاط↜❪${game[2]}❫*\n*❍━━━══━━❪🫦❫━━══━━━❍*`)
        clearTimeout(game[3])
        delete this.tekateki[id]
    } else if (score >= threshold) {
        await m.reply('*❍━━━══━━❪🫦❫━━══━━━❍*\n*｢🍬｣⇇اقـتـربـت مـن الاجـابـه*\n*❍━━━══━━❪🫦❫━━══━━━❍*')
    } else {
        await m.reply('*❍━━━══━━❪🫦❫━━══━━━❍*\n*｢🍬｣⇇الاجـابـه خـلـط*\n*❍━━━══━━❪🫦❫━━══━━━❍*')
    }
    return !0
}

handler.exp = 0

export default handler
