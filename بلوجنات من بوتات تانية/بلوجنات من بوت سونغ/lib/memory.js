// JSON-backed Map used by system.js to keep its per-chat sessions.
import fs from 'fs'
import path from 'path'
import { DATA_DIR } from './kit.js'

const file = () => path.join(DATA_DIR, 'system-memory.json')

export async function loadMemory() {
    try {
        const raw = JSON.parse(fs.readFileSync(file(), 'utf8'))
        return new Map(Object.entries(raw || {}))
    } catch {
        return new Map()
    }
}

export async function saveMemory(map) {
    try {
        fs.mkdirSync(DATA_DIR, { recursive: true })
        fs.writeFileSync(file(), JSON.stringify(Object.fromEntries(map || new Map())), 'utf8')
        return true
    } catch {
        return false
    }
}
