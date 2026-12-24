import assert from 'node:assert/strict'
import { test } from 'node:test'
import { releaseText } from '../plugins/تحديث-تلقائي.js'

test('the update card carries the download link in the text itself', () => {
  const text = releaseText(
    { tag: 'v1.0.0-new', zipUrl: 'https://example.test/full.zip', zipSize: 251244330 },
    { tag: 'v1.0.0-old' }
  )
  assert.match(text, /v1\.0\.0-new/)
  assert.match(text, /v1\.0\.0-old/)
  assert.match(text, /https:\/\/example\.test\/full\.zip/)
  assert.match(text, /239\.6 MB/)
})

test('it falls back to the release page when there is no asset', () => {
  const text = releaseText({ tag: 'v2', url: 'https://example.test/rel' }, {})
  assert.match(text, /https:\/\/example\.test\/rel/)
})
