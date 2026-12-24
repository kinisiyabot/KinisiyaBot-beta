import assert from 'node:assert/strict'
import { test } from 'node:test'
import { youtubeFailureText, YOUTUBE_HINT } from '../lib/youtube.js'

test('a 403 gets the cookies/proxy hint', () => {
  const text = youtubeFailureText('ERROR: unable to download video data: HTTP Error 403: Forbidden')
  assert.match(text, /403/)
  assert.ok(text.includes(YOUTUBE_HINT))
})

test('no hint when cookies are already configured', () => {
  const text = youtubeFailureText('ERROR: HTTP Error 403: Forbidden', { cookies: true })
  assert.doesNotMatch(text, /session\/youtube-cookies\.txt/)
})

test('unrelated errors stay short', () => {
  const text = youtubeFailureText('ERROR: Video unavailable')
  assert.equal(text, 'يوتيوب رفض التحميل من سيرفر البوت — ERROR: Video unavailable')
})
