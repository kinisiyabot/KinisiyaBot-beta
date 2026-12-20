// Shared helpers for the Songs plugin set. No network and no side effects at
// import time: every plugin stays loadable even without keys or data.
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

export const DATA_DIR = process.env.SONGS_DATA_DIR || path.join(process.cwd(), 'session', 'songs')

const ensureDir = () => fs.mkdirSync(DATA_DIR, { recursive: true })

export function store(name, fallback = {}) {
    ensureDir()
    const file = path.join(DATA_DIR, `${String(name).replace(/[^a-z0-9_-]/gi, '_')}.json`)
    const read = () => {
        try {
            return JSON.parse(fs.readFileSync(file, 'utf8'))
        } catch {
            return JSON.parse(JSON.stringify(fallback))
        }
    }
    const write = (value) => {
        fs.writeFileSync(file, JSON.stringify(value, null, 2))
        return value
    }
    return { read, write, file, update(fn) { const next = fn(read()); write(next); return next } }
}

export const rand = (list) => list[Math.floor(Math.random() * list.length)]
export const int = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
export const shuffle = (list) => {
    const copy = [...list]
    for (let i = copy.length - 1; i > 0; i--) {
        const j = int(0, i)
        ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy
}
export const unique = (list) => [...new Set(list)]
export const words = (text = '') => String(text).toLowerCase().match(/[a-z0-9']+/g) || []
export const num = (value, fallback = NaN) => {
    const parsed = Number(String(value).replace(/,/g, ''))
    return Number.isFinite(parsed) ? parsed : fallback
}
export const fmt = (value, digits = 2) => Number(value).toLocaleString('en-US', { maximumFractionDigits: digits })
export const pct = (part, total) => (total ? `${((part / total) * 100).toFixed(1)}%` : '0%')
export const bar = (value, max, size = 12) => {
    const filled = clamp(Math.round((value / max) * size), 0, size)
    return '█'.repeat(filled) + '░'.repeat(size - filled)
}
export const humanMs = (value) => {
    const seconds = Math.max(0, Math.round(value / 1000))
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ${seconds % 60}s`
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}
export const usage = (m, usedPrefix, command, hint = '') =>
    m.reply(`Usage: ${usedPrefix}${command}${hint ? ' ' + hint : ''}`)
export const code = (text) => '```' + String(text) + '```'
export const hash = (algo, text) => crypto.createHash(algo).update(String(text)).digest('hex')
export const token = (bytes = 8) => crypto.randomBytes(bytes).toString('hex')
export const dayKey = (date = new Date()) => date.toISOString().slice(0, 10)
export const table = (headers, rows) => {
    const all = [headers, ...rows].map((row) => row.map((cell) => String(cell)))
    const widths = headers.map((_, i) => Math.max(...all.map((row) => row[i].length)))
    return all.map((row) => row.map((cell, i) => cell.padEnd(widths[i])).join(' │ ')).join('\n')
}
export const escapeRe = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const STOPWORDS = new Set(
    'a an the and or but if then than that this these those of in on at to for from with without by as is are was were be been being it its i you he she we they them his her their our your not no yes do does did done have has had can could should would will just about into over under again very too also more most some any all each few other such only own same so up down out off why how what when where who whom which while because before after above below between both during through'.split(
        ' '
    )
)

export async function fetchJson(url, { timeout = 10000, ...options } = {}) {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(timeout) })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return response.json()
}

export const AI = {
    base: () => process.env.AI_API_BASE || 'https://api.groq.com/openai/v1',
    key: () => process.env.AI_API_KEY || process.env.GROQ_API_KEY || '',
    model: () => process.env.AI_MODEL || 'llama-3.3-70b-versatile',
}

export async function askAI(messages, { model, base, key, temperature = 0.7, maxTokens = 700 } = {}) {
    const apiKey = key || AI.key()
    if (!apiKey) {
        const error = new Error('AI_API_KEY is not set')
        error.code = 'NO_KEY'
        throw error
    }
    const data = await fetchJson(`${base || AI.base()}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: model || AI.model(), messages, temperature, max_tokens: maxTokens }),
        timeout: 30000,
    })
    const text = data?.choices?.[0]?.message?.content
    if (!text) throw new Error('empty AI response')
    return String(text).trim()
}

export function aiError(m, error) {
    if (error?.code === 'NO_KEY') {
        return m.reply(
            '🔑 *AI is not configured.*\nSet `AI_API_KEY` (and optionally `AI_API_BASE`, `AI_MODEL`) then restart the bot.'
        )
    }
    return m.reply(`❌ *AI request failed:* ${error.message}`)
}
