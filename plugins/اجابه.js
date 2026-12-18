import similarity from 'similarity'

const threshold = 0.72
const guessThreshold = 0.45

// بلوجن الأجوبة ديال "عين" (conn.tebakbendera). كان كيشتغل غير إلا كان
// المستخدم كيردّ على السؤال بـ quote، لهذا كانت الألعاب كتبان ميتة.
export async function before(m) {
    const id = m.chat
    const game = this.tebakbendera?.[id]
    if (!game || !m.text || m.fromMe) return !0

    const answer = String(m.text).toLowerCase().trim()
    if (!answer || /^[#!./-]/.test(answer) || /.*hhint/i.test(answer)) return !0

    const expected = String(game[1]?.name || '').toLowerCase().trim()
    if (!expected) return !0

    const score = similarity(answer, expected)
    const isReply = Boolean(m.quoted?.fromMe && m.quoted.id === game[0]?.id)
    const isSurrender = /^(انسحب|surr?ender)$/i.test(answer)
    if (!isReply && !isSurrender && score < guessThreshold) return !0

    if (isSurrender) {
        clearTimeout(game[3])
        delete this.tebakbendera[id]
        return this.reply(m.chat, '*── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ──*\n*┊:•⪼ ❪🐍❫⇇كنت ممكن تكسب لو فكرت شويه 🐤🍬*\n*── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ──*', m)
    }

    if (answer === expected) {
        if (global.db?.data?.users?.[m.sender]) global.db.data.users[m.sender].exp += game[2]
        await this.reply(m.chat, `*── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ──*\n*┊:•⪼ ❪🫦❫⇇مبروك الايجابه صح🐤👏*\n*┊:•⪼الجائزه⇇❪${game[2]}❫*\n*── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ──*`, m)
        clearTimeout(game[3])
        delete this.tebakbendera[id]
    } else if (score >= threshold) {
        await m.reply('*── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ──*\n*┊:•⪼ ❪🐍❫⇇قربت من الايجابه يا عثليه 🐤🍬*\n*── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ──*')
    } else {
        await this.reply(m.chat, '*── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ──*\n*┊:•⪼ ❪😂❫⇇اجابتك غلط يا مز/ه🐤💔*\n*── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ──*', m)
    }

    return !0
}

export const exp = 0
