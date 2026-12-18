import { AI } from '../lib/kit.js'

// Shows whether the AI bridge is usable without ever printing the key.
const handler = async (m) => {
    const key = AI.key()
    const masked = key ? `${key.slice(0, 4)}…${key.slice(-4)} (${key.length} chars)` : 'not set'
    await m.reply(
        [
            '⚙️ *AI configuration*',
            `• Base URL: ${AI.base()}`,
            `• Model: ${AI.model()}`,
            `• Key: ${masked}`,
            '',
            key ? '✅ Ready. Try .askai <question>' : '⚠️ Set AI_API_KEY in the environment, then restart.',
            'Per-command overrides: AI_MODEL_GPT, AI_MODEL_CLAUDE, AI_MODEL_DEEPSEEK, …',
        ].join('\n')
    )
}

handler.help = ['aiconfig']
handler.tags = ['ai']
handler.command = /^(aiconfig)$/i

export default handler
