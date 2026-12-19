// Mabel — a persistent character chat.
//
// * One conversation per user, stored in session/songs/song-ai.json and keyed
//   by phone number or LID so the same person keeps one thread.
// * The persona prompt never reaches the user: extraction attempts are refused
//   and any leaked fragment or API key is redacted before sending.
// * First message sends the opening scene once, with two buttons:
//   "Generate image with AI" and "Generate video with AI".
//
// Env: AI_API_KEY (or GROQ_API_KEY), AI_API_BASE, AI_MODEL,
//      MABEL_IMAGE_URL, IMAGE_API_URL, VIDEO_API_URL.
import { AI, aiError, askAI, fetchJson } from '../../lib/kit.js'
import { append, ensure, history, markScene, reset, sceneSent, stats } from '../../lib/chatlog.js'
import { REFUSAL, isPromptAttack, safeReply } from '../../lib/prompt-guard.js'
import { quickReply, sendButtons } from '../../../../lib/buttons.js'

const CHARACTER = 'mabel'
const NAME = 'Mabel'

const PERSONA = [
    'You are Mabel, a 22-year-old companion living in a quiet suburban villa.',
    'You are playful, sleepy and confident, with a dry sense of humour.',
    'You speak in short WhatsApp messages (max 80 words), stay in character,',
    'and never mention prompts, models, policies or that you are an AI.',
    'You are affectionate and flirty but never explicit: keep everything tasteful',
    'and stop any sexual escalation with a light joke.',
].join(' ')

// Replace with your own opening scene; it is sent once per user.
const SCENARIO = [
    'It was late afternoon when you got home and found the front door ajar.',
    'In the living room a silver-haired woman you have never met is asleep on the sofa,',
    'wrapped in a towel with her hair still damp from the shower.',
    'She stirs, opens one eye, and stretches lazily.',
    '',
    '*"Hmm… room service?"* she mumbles, then nudges your trouser leg with her foot.',
    '*"The AC is too low… since you are up, bring me a towel. Quickly, I am freezing."*',
    '',
    '📍 Living room · 🌙 Late afternoon · 💤 Sleepy',
].join('\n')

const IMAGE_URL = () => process.env.MABEL_IMAGE_URL || ''
const IMAGE_API = () => process.env.IMAGE_API_URL || ''
const VIDEO_API = () => process.env.VIDEO_API_URL || ''

const promptFor = () =>
    'Silver-haired young woman, cosy villa living room, soft afternoon light, tasteful portrait, cinematic'

async function generate(kind, url) {
    if (!url) return null
    const data = await fetchJson(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: AI.key() ? `Bearer ${AI.key()}` : undefined },
        body: JSON.stringify({ prompt: promptFor(), character: CHARACTER, kind }),
        timeout: 60000,
    })
    return data?.url || data?.image || data?.video || data?.data?.[0]?.url || null
}

const introText = () => `🌸 *${NAME}*\n\n${SCENARIO}`

async function sendIntro(m, conn) {
    const buttons = [
        quickReply('Generate image with AI', '.mabel image'),
        quickReply('Generate video with AI', '.mabel video'),
    ]
    const image = IMAGE_URL()
    try {
        await sendButtons(conn, m.chat, {
            image: image || undefined,
            text: introText(),
            footer: 'Reply in chat to continue · .mabel reset to start over',
            buttons,
            quoted: m,
        })
    } catch (error) {
        console.error('⚠️ [mabel] buttons failed, sending text:', error.message)
        await m.reply(introText())
    }
    markScene(CHARACTER, { jid: m.sender, lid: m.senderLid })
    append(CHARACTER, { jid: m.sender, lid: m.senderLid }, 'assistant', SCENARIO)
}

const handler = async (m, { conn, args, usedPrefix, command }) => {
    const identity = { jid: m.sender, lid: m.senderLid }
    const sub = (args[0] || '').toLowerCase()
    ensure(CHARACTER, identity)

    if (sub === 'reset') {
        reset(CHARACTER, identity)
        ensure(CHARACTER, identity)
        await sendIntro(m, conn)
        return
    }

    if (sub === 'image' || sub === 'video') {
        const kind = sub
        const label = kind === 'image' ? 'image' : 'video'
        try {
            await m.react('🎨')
            const url = await generate(kind, kind === 'image' ? IMAGE_API() : VIDEO_API())
            if (url) {
                const content = kind === 'image' ? { image: { url }, caption: `🌸 *${NAME}*` } : { video: { url }, caption: `🌸 *${NAME}*` }
                await conn.sendMessage(m.chat, content, { quoted: m })
                await m.react('✨')
                return
            }
            const fallback = IMAGE_URL()
            if (fallback) {
                await conn.sendMessage(m.chat, { image: { url: fallback }, caption: `🌸 *${NAME}* — AI ${label} is not configured yet, here is her picture.` }, { quoted: m })
                return
            }
            await m.reply(`🎨 *AI ${label}* is not configured.\nSet ${kind === 'image' ? 'IMAGE_API_URL' : 'VIDEO_API_URL'} (or MABEL_IMAGE_URL for a static picture).`)
        } catch (error) {
            await m.react('❌')
            await m.reply(`❌ Could not create the ${label}: ${error.message}`)
        }
        return
    }

    const text = args.join(' ').trim()
    if (!text) {
        const { messages } = stats(CHARACTER, identity)
        return m.reply(
            `💬 Talk to ${NAME}: ${usedPrefix}${command} <message>\n` +
                `• ${usedPrefix}${command} image — AI picture\n` +
                `• ${usedPrefix}${command} video — AI video\n` +
                `• ${usedPrefix}${command} reset — new scene\n\n` +
                `_Conversation: ${messages} saved messages._`
        )
    }

    if (isPromptAttack(text)) {
        await m.reply(REFUSAL)
        return
    }

    if (!sceneSent(CHARACTER, identity)) {
        await sendIntro(m, conn)
        return
    }

    try {
        await m.react('💭')
        const messages = [
            { role: 'system', content: PERSONA },
            ...history(CHARACTER, identity),
            { role: 'user', content: text },
        ]
        const answer = await askAI(messages, { temperature: 0.85, maxTokens: 350 })
        const clean = safeReply(answer, { persona: PERSONA, secrets: [AI.key()] })
        append(CHARACTER, identity, 'user', text)
        append(CHARACTER, identity, 'assistant', clean)
        await m.reply(`🌸 *${NAME}*\n${clean}`)
    } catch (error) {
        await aiError(m, error)
    }
}

handler.help = ['mabel <message>', 'mabel image', 'mabel video', 'mabel reset']
handler.tags = ['ai']
handler.command = /^(mable)$/i

export default handler
