// Per-user conversation storage for the character plugins.
//
// One file for every character: session/songs/song-ai.json
//   { "mabel": { "p:2126…": { aliases, jid, lid, sceneSent, messages: [...] } } }
//
// A user is keyed by phone number when known and by LID otherwise, and the
// alias list keeps one conversation when WhatsApp switches between the two.
import { store } from './kit.js'
import { aliasesOf, bareJid, learnIdentity, toNumber } from '../../../lib/identity.js'

export const MAX_STORED = 80
export const MAX_CONTEXT = 14

const book = () => store('song-ai')

export function aliasesFor({ jid, lid } = {}) {
    learnIdentity(jid, lid)
    const out = new Set()
    for (const value of [jid, lid]) {
        const number = toNumber(value)
        if (!number) continue
        out.add(number)
        for (const alias of aliasesOf(number) || []) out.add(alias)
    }
    return [...out]
}

export function findKey(character, aliases, data = book().read()) {
    const bucket = data[character] || {}
    for (const [key, record] of Object.entries(bucket)) {
        const stored = new Set([...(record.aliases || []), toNumber(key.replace(/^p:/, ''))].filter(Boolean))
        if (aliases.some((alias) => stored.has(alias))) return key
    }
    return null
}

export function ensure(character, identity, defaults = {}) {
    const chats = book()
    const data = chats.read()
    const aliases = aliasesFor(identity)
    let key = findKey(character, aliases, data)
    if (!key) {
        key = aliases.length ? `p:${aliases[0]}` : `j:${bareJid(identity?.jid || identity?.lid) || 'unknown'}`
    }
    const bucket = (data[character] = data[character] || {})
    const record = (bucket[key] = bucket[key] || {
        aliases,
        jid: identity?.jid || '',
        lid: identity?.lid || '',
        createdAt: Date.now(),
        sceneSent: false,
        messages: [],
        ...defaults,
    })
    record.aliases = [...new Set([...(record.aliases || []), ...aliases])]
    if (identity?.jid) record.jid = identity.jid
    if (identity?.lid) record.lid = identity.lid
    record.lastActive = Date.now()
    chats.write(data)
    return { key, record }
}

export function append(character, identity, role, content) {
    const chats = book()
    const data = chats.read()
    const aliases = aliasesFor(identity)
    const key = findKey(character, aliases, data) || `p:${aliases[0] || 'unknown'}`
    const bucket = (data[character] = data[character] || {})
    const record = (bucket[key] = bucket[key] || { aliases, messages: [], sceneSent: false, createdAt: Date.now() })
    record.aliases = [...new Set([...(record.aliases || []), ...aliases])]
    record.messages.push({ role, content: String(content), at: Date.now() })
    if (record.messages.length > MAX_STORED) record.messages = record.messages.slice(-MAX_STORED)
    record.lastActive = Date.now()
    chats.write(data)
    return record
}

export function history(character, identity, limit = MAX_CONTEXT) {
    const data = book().read()
    const key = findKey(character, aliasesFor(identity), data)
    if (!key) return []
    return (data[character][key].messages || []).slice(-limit).map(({ role, content }) => ({ role, content }))
}

export function markScene(character, identity) {
    const chats = book()
    const data = chats.read()
    const key = findKey(character, aliasesFor(identity), data)
    if (!key) return false
    data[character][key].sceneSent = true
    chats.write(data)
    return true
}

export function sceneSent(character, identity) {
    const data = book().read()
    const key = findKey(character, aliasesFor(identity), data)
    return Boolean(key && data[character][key].sceneSent)
}

export function reset(character, identity) {
    const chats = book()
    const data = chats.read()
    const key = findKey(character, aliasesFor(identity), data)
    if (!key) return false
    delete data[character][key]
    chats.write(data)
    return true
}

export function stats(character, identity) {
    const data = book().read()
    const key = findKey(character, aliasesFor(identity), data)
    if (!key) return { messages: 0, since: null }
    const record = data[character][key]
    return { messages: record.messages.length, since: record.createdAt }
}
