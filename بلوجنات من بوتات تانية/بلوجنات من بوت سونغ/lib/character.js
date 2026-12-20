// Shared engine for the aisex characters.
//
// Each plugin is a thin wrapper: createCharacter({ key }) builds the handler,
// so every character behaves the same way — one stored thread per user, an
// opening scene sent once, and image / video / reset sub-commands.
//
// Env: AI_API_KEY (or GROQ_API_KEY), AI_API_BASE, AI_MODEL, IMAGE_API_URL,
//      VIDEO_API_URL, and <CHARACTER>_IMAGE_URL for the static picture.
import { AI, aiError, askAI, fetchJson } from './kit.js'
import { AI_CONFIG } from '../ai/aisex/config.js'
import { append, ensure, history, markScene, reset, sceneSent, stats } from './chatlog.js'
import { REFUSAL, isPromptAttack, safeReply } from './prompt-guard.js'
import { character } from './personas.js'
import { quickReply, sendButtons } from '../../../lib/buttons.js'

const imageUrl = (key) => process.env[`${key.toUpperCase()}_IMAGE_URL`] || process.env.SONGS_IMAGE_URL || ''
const imageApi = () => process.env.IMAGE_API_URL || ''
const videoApi = () => process.env.VIDEO_API_URL || ''

async function generate({ kind, url, prompt, key }) {
    if (!url) return null
    const data = await fetchJson(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${AI_CONFIG.key}`,
        },
        body: JSON.stringify({ prompt, character: key, kind }),
        timeout: 60000,
    })
    return data?.url || data?.image || data?.video || data?.data?.[0]?.url || null
}

export function createCharacter({ key, temperature = 0.85, maxTokens = 350 }) {
    const profile = character(key)
    if (!profile) throw new Error(`unknown character: ${key}`)
    const { name, emoji, persona, scenario } = profile
    const identityOf = (m) => ({ jid: m.sender, lid: m.senderLid })

    async function sendScene(m, conn) {
        const buttons = [
            quickReply('Generate image with AI', `.${key} image`),
            quickReply('Generate video with AI', `.${key} video`),
        ]
        const image = imageUrl(key)
        const text = `${emoji} *${name}*\n\n${scenario}`
        try {
            await sendButtons(conn, m.chat, {
                image: image || undefined,
                text,
                footer: `Reply to continue · .${key} reset to start over`,
                buttons,
                quoted: m,
            })
        } catch (error) {
            console.error(`⚠️ [${key}] buttons failed, sending text:`, error.message)
            await m.reply(text)
        }
        markScene(key, identityOf(m))
        append(key, identityOf(m), 'assistant', scenario)
    }

    return async function handler(m, { conn, args, usedPrefix, command }) {
        const identity = identityOf(m)
        const sub = (args[0] || '').toLowerCase()
        ensure(key, identity)

        if (sub === 'reset') {
            reset(key, identity)
            ensure(key, identity)
            await sendScene(m, conn)
            return
        }

        if (sub === 'image' || sub === 'video') {
            const label = sub
            try {
                await m.react('🎨')
                const url = await generate({
                    kind: sub,
                    url: sub === 'image' ? imageApi() : videoApi(),
                    prompt: `${name}: ${scenario.replace(/\n+/g, ' ').slice(0, 180)}`,
                    key,
                })
                if (url) {
                    const content =
                        sub === 'image'
                            ? { image: { url }, caption: `${emoji} *${name}*` }
                            : { video: { url }, caption: `${emoji} *${name}*` }
                    await conn.sendMessage(m.chat, content, { quoted: m })
                    await m.react('✨')
                    return
                }
                const fallback = imageUrl(key)
                if (fallback) {
                    await conn.sendMessage(
                        m.chat,
                        { image: { url: fallback }, caption: `${emoji} *${name}* — AI ${label} is not configured yet, here is her picture.` },
                        { quoted: m }
                    )
                    return
                }
                await m.reply(
                    `🎨 *AI ${label}* is not configured.\nSet ${sub === 'image' ? 'IMAGE_API_URL' : 'VIDEO_API_URL'} (or ${key.toUpperCase()}_IMAGE_URL for a static picture).`
                )
            } catch (error) {
                await m.react('❌')
                await m.reply(`❌ Could not create the ${label}: ${error.message}`)
            }
            return
        }

        const text = args.join(' ').trim()
        if (!text) {
            const { messages } = stats(key, identity)
            return m.reply(
                `💬 Talk to ${name}: ${usedPrefix}${command} <message>\n` +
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

        if (!sceneSent(key, identity)) {
            await sendScene(m, conn)
            return
        }

        try {
            await m.react('💭')
            const messages = [{ role: 'system', content: persona }, ...history(key, identity), { role: 'user', content: text }]
            const answer = await askAI(messages, {
                key: AI_CONFIG.key,
                base: AI_CONFIG.base,
                model: AI_CONFIG.model,
                temperature,
                maxTokens,
            })
            const clean = safeReply(answer, { persona, secrets: [AI_CONFIG.key, AI.key()] })
            append(key, identity, 'user', text)
            append(key, identity, 'assistant', clean)
            await m.reply(`${emoji} *${name}*\n${clean}`)
        } catch (error) {
            await aiError(m, error)
        }
    }
}
