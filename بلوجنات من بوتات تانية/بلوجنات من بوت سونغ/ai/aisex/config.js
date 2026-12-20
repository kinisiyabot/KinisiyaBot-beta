// Shared AI settings for every aisex character.
//
// The key itself is NOT stored in git: GitHub push protection rejects
// committed OpenRouter keys, and a public repo would leak it anyway.
// Put it in ai/aisex/config.local.json (gitignored) or in the environment:
//
//   { "key": "sk-or-v1-…", "base": "https://openrouter.ai/api/v1", "model": "gryphe/mythomax-l2-13b" }
//
// Precedence: environment > config.local.json > defaults below.
import fs from 'fs'

function local() {
    try {
        return JSON.parse(fs.readFileSync(new URL('./config.local.json', import.meta.url), 'utf8'))
    } catch {
        return {}
    }
}

const file = local()

export const AI_CONFIG = {
    key: process.env.AI_API_KEY || process.env.GROQ_API_KEY || file.key || '',
    base: process.env.AI_API_BASE || file.base || 'https://openrouter.ai/api/v1',
    model: process.env.AI_MODEL || file.model || 'gryphe/mythomax-l2-13b',
    temperature: 0.85,
    maxTokens: 400,
}
