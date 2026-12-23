import test from 'node:test'
import assert from 'node:assert'
import { chmodSync, mkdtempSync, writeFileSync, statSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from '../بلوجنات من بوتات تانية/بلوجنات من بوت سونغ/lib/media.js'

test('a binary that lost its execute bit is fixed and run', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'unlock-'))
    const bin = join(dir, 'hello.sh')
    writeFileSync(bin, '#!/bin/sh\necho unlocked\n')
    chmodSync(bin, 0o644)
    try {
        const out = await run(bin, [], 20000)
        assert.match(out.stdout, /unlocked/)
        assert.ok(statSync(bin).mode & 0o100)
    } finally {
        rmSync(dir, { recursive: true, force: true })
    }
})
