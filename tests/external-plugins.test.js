import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { loadExternalPlugins, listPluginFiles } from '../lib/external-plugins.js'

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'ext-'))
  mkdirSync(join(dir, 'ai', 'aisex'), { recursive: true })
  writeFileSync(join(dir, 'ai', 'gpt.js'), "const h = async () => {}; h.command = /^(gpt)$/i; export default h;")
  writeFileSync(join(dir, 'ai', 'aisex', 'mable.js'), "export const handler = async () => {}; handler.command = /^(mable)$/i;")
  writeFileSync(join(dir, 'ai', 'empty.js'), '')
  writeFileSync(join(dir, 'ai', 'boom.js'), "throw new Error('kaboom')")
  writeFileSync(join(dir, 'notes.txt'), 'ignored')
  return dir
}

test('nested plugins are discovered and loaded with a prefix', async () => {
  const dir = fixture()
  const plugins = {}
  const report = await loadExternalPlugins([dir], { prefix: 'songs', plugins })

  assert.deepEqual(report.loaded.sort(), ['songs:ai/aisex/mable.js', 'songs:ai/gpt.js'])
  assert.ok(plugins['songs:ai/gpt.js'], 'gpt plugin registered')
  assert.ok(plugins['songs:ai/aisex/mable.js'], 'nested plugin registered')
})

test('broken and empty plugins never abort the others', async () => {
  const dir = fixture()
  const plugins = {}
  const report = await loadExternalPlugins([dir], { prefix: 'songs', plugins })
  const failed = Object.fromEntries(report.failed)

  assert.match(String(failed['songs:ai/boom.js']), /kaboom/)
  assert.equal(failed['songs:ai/empty.js'], 'no handler')
  assert.ok(plugins['songs:ai/gpt.js'], 'a failing plugin must not stop the rest')
})

test('a command already registered by the bot is not overridden', async () => {
  const dir = fixture()
  writeFileSync(join(dir, 'ai', 'dup.js'), "const h = async () => {}; h.command = /^(gpt)$/i; export default h;")
  const existing = async () => {}
  existing.command = /^(gpt)$/i
  const plugins = { 'gpt.js': existing }
  const report = await loadExternalPlugins([dir], { prefix: 'songs', plugins })

  assert.deepEqual(report.duplicates.sort(), ['songs:ai/dup.js', 'songs:ai/gpt.js'])
  assert.equal(plugins['gpt.js'], existing, 'original plugin kept')
  assert.equal(plugins['songs:ai/gpt.js'], undefined)
})

test('listPluginFiles ignores non-js files and node_modules', () => {
  const dir = fixture()
  mkdirSync(join(dir, 'node_modules', 'x'), { recursive: true })
  writeFileSync(join(dir, 'node_modules', 'x', 'index.js'), '')
  const files = listPluginFiles(dir).map((f) => f.slice(dir.length + 1))

  assert.ok(!files.some((f) => f.includes('node_modules')))
  assert.ok(!files.includes('notes.txt'))
  assert.ok(files.includes('ai/gpt.js'))
})
