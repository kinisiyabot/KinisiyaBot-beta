import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isNewerRelease, latestRelease, localBuild } from '../lib/auto-update.js'

test('a release whose tag carries our sha is not newer', () => {
  const local = { tag: 'v1.0.0-a4b60af', sha: 'a4b60af' }
  assert.equal(isNewerRelease(local, { tag: 'v1.0.0-a4b60af' }), false)
  assert.equal(isNewerRelease(local, { tag: 'v1.0.0-ffffff1' }), true)
  assert.equal(isNewerRelease(local, { tag: '' }), false)
  assert.equal(isNewerRelease({}, { tag: 'v2.0.0' }), true)
})

test('localBuild reads build.json and tolerates a missing file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'build-'))
  try {
    assert.deepEqual(localBuild(dir), { tag: '', sha: '', built: '' })
    writeFileSync(join(dir, 'build.json'), JSON.stringify({ tag: 'v1.0.0-abc', commit: 'abc', built: '2026-01-01' }))
    assert.deepEqual(localBuild(dir), { tag: 'v1.0.0-abc', sha: 'abc', built: '2026-01-01' })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('latestRelease picks the full package asset', async () => {
  const fetchImpl = async () => ({
    ok: true,
    json: async () => ({
      tag_name: 'v1.0.0-abc',
      name: 'build',
      html_url: 'https://example.test/rel',
      assets: [
        { name: 'KinisiyaBot-beta.zip', size: 10, browser_download_url: 'https://example.test/light.zip' },
        { name: 'KinisiyaBot-beta-full.zip', size: 20, browser_download_url: 'https://example.test/full.zip' }
      ]
    })
  })
  const release = await latestRelease({ fetchImpl })
  assert.equal(release.tag, 'v1.0.0-abc')
  assert.equal(release.zipUrl, 'https://example.test/full.zip')
  assert.equal(release.zipSize, 20)
})
