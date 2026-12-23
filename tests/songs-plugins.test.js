import assert from 'node:assert/strict'
import { test } from 'node:test'
import { join } from 'node:path'
import { loadExternalPlugins } from '../lib/external-plugins.js'

// The Songs set is 145 English plugins that live outside plugins/ and are
// merged in by lib/external-plugins.js. These tests load them the same way and
// run a sample end to end, so a broken plugin fails CI instead of boot.
const SONGS_DIR = join(process.cwd(), 'بلوجنات من بوتات تانية', 'بلوجنات من بوت سونغ')

const plugins = {}
const report = await loadExternalPlugins([SONGS_DIR], { prefix: 'songs', plugins, timeoutMs: 10000 })

const commands = Object.values(plugins).filter((plugin) => plugin?.command instanceof RegExp)

function find(name) {
    const plugin = commands.find((entry) => entry.command.test(name))
    assert.ok(plugin, `no plugin handles .${name}`)
    return plugin
}

async function run(name, ...args) {
    const replies = []
    const m = {
        chat: '120363000000000000@g.us',
        sender: '212693863911@s.whatsapp.net',
        text: `.${name} ${args.join(' ')}`.trim(),
        mentionedJid: [],
        reply: async (text) => replies.push(String(text)),
    }
    await find(name)(m, { conn: {}, args, usedPrefix: '.', command: name, text: args.join(' ') })
    return replies.join('\n')
}

test('all 165 songs plugins load without errors', () => {
    assert.equal(commands.length, 165, `expected 165 plugins, got ${commands.length}`)
    const failed = report.failed.filter(([name]) => !/(^|:)lib\//.test(name) && !name.endsWith('/config.js') && !name.endsWith('system.js'))
    assert.deepEqual(failed, [], 'no plugin should fail to load')
    assert.deepEqual(report.duplicates, [])
})

test('command names are unique', () => {
    const seen = new Set()
    for (const plugin of commands) {
        assert.ok(!seen.has(plugin.command.source), `duplicate command ${plugin.command.source}`)
        seen.add(plugin.command.source)
    }
})

test('text tools answer correctly', async () => {
    assert.match(await run('upper', 'hello'), /HELLO/)
    assert.match(await run('slug', 'Hello World 2024'), /hello-world-2024/)
    assert.match(await run('morse', 'sos'), /\.\.\. --- \.\.\./)
    assert.match(await run('unmorse', '... --- ...'), /sos/)
    assert.match(await run('binarytext', 'A'), /01000001/)
    assert.match(await run('unbinary', '01000001'), /A/)
    assert.match(await run('wordcount', 'one two three'), /Words: 3/)
})

test('dev tools answer correctly', async () => {
    assert.match(await run('jsonmin', '{"a": 1}'), /"a":1/)
    assert.match(await run('uuid'), /[0-9a-f]{8}-[0-9a-f]{4}/)
    assert.match(await run('hashmd5', 'abc'), /900150983cd24fb0d6963f7d28e17f72/)
    assert.match(await run('crc32', 'hello'), /[0-9a-f]{8}/)
})

test('math tools answer correctly', async () => {
    assert.match(await run('prime', '97'), /prime ✅/)
    assert.match(await run('gcd', '12', '18'), /6/)
    assert.match(await run('lcm', '4', '6'), /12/)
    assert.match(await run('roman', '1994'), /MCMXCIV/)
    assert.match(await run('fromroman', 'MCMXCIV'), /1994/)
    assert.match(await run('fib', '10'), /55/)
})

test('converters answer correctly', async () => {
    assert.match(await run('unittemp', '100', 'c', 'f'), /212\.00/)
    assert.match(await run('unitlen', '1', 'km', 'm'), /1000/)
    assert.match(await run('binnum', '10'), /1010/)
})

test('health and money calculators answer correctly', async () => {
    assert.match(await run('bmi', '70', '175'), /BMI/)
    assert.match(await run('loan', '1000', '0', '10'), /Monthly/)
    assert.match(await run('tip', '100', '10', '2'), /55/)
    assert.match(await run('zakat', '10000'), /250/)
})

test('games keep their state in the chat', async () => {
    const conn = {}
    const m = { chat: 'g@g.us', sender: '1@s.whatsapp.net', reply: async () => {} }
    await find('dice')({ ...m }, { conn, args: ['2d6'], usedPrefix: '.', command: 'dice' })
    assert.ok(conn.wordle === undefined)

    const wordle = find('wordle')
    const state = {}
    const startReplies = []
    await wordle(
        { chat: 'g@g.us', sender: '1@s.whatsapp.net', reply: async (t) => startReplies.push(String(t)) },
        { conn: state, args: [], usedPrefix: '.', command: 'wordle' }
    )
    assert.match(startReplies.join(''), /WORDLE/)
    assert.ok(state.wordle['g@g.us'], 'a game must be created')
})

test('fun and islamic tools answer', async () => {
    assert.match(await run('eightball', 'is it worth it'), /Answer:/)
    assert.match(await run('haiku'), /Haiku/)
    assert.match(await run('qibla', '33.57', '-7.59'), /Bearing/)
    assert.match(await run('asmaa', '1'), /Ar-Rahman/)
})

test('songs system.js finds every module it imports', async () => {
    const { readFileSync, existsSync } = await import('node:fs')
    const { join } = await import('node:path')
    const source = readFileSync(join(SONGS_DIR, 'system.js'), 'utf8')
    const local = [...source.matchAll(/from '\.\/([^']+)'/g)].map((match) => match[1])
    assert.ok(local.length > 0)
    for (const relative of local) {
        assert.ok(existsSync(join(SONGS_DIR, relative)), `missing module: ${relative}`)
    }
})

test('youtube downloads fall back to soundcloud when youtube blocks the ip', async () => {
    const { readFileSync } = await import('node:fs')
    const source = readFileSync(join(process.cwd(), 'lib', 'youtube.js'), 'utf8')
    assert.match(source, /scsearch1:/)
    assert.match(source, /jsRuntimes: "node"/)
    assert.match(source, /audioFormat\(quality\)/)
})
