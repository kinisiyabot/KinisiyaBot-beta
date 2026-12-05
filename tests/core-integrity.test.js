import test from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CORE_DIR, sha256, verifyCoreFiles } from '../lib/core/guard.js'

const realFiles = ['identity.js', 'persona.js']

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'kinisiya-core-'))
  for (const file of realFiles) copyFileSync(join(CORE_DIR, file), join(dir, file))
  const hashes = Object.fromEntries(
    realFiles.map((file) => [file, sha256(readFileSync(join(dir, file)))]),
  )
  return { dir, hashes }
}

test('the committed core passes its own integrity check', () => {
  const result = verifyCoreFiles()
  assert.equal(result.ok, true, result.failures.join('\n'))
})

test('a modified core file fails', () => {
  const { dir, hashes } = fixture()
  writeFileSync(join(dir, 'identity.js'), 'tampered')
  const result = verifyCoreFiles({ dir, hashes })
  assert.equal(result.ok, false)
  assert.match(result.failures.join('\n'), /identity\.js: modified/)
  rmSync(dir, { recursive: true, force: true })
})

test('a missing core file fails', () => {
  const { dir, hashes } = fixture()
  rmSync(join(dir, 'persona.js'))
  const result = verifyCoreFiles({ dir, hashes })
  assert.equal(result.ok, false)
  assert.match(result.failures.join('\n'), /persona\.js: missing/)
  rmSync(dir, { recursive: true, force: true })
})
