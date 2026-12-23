import assert from 'node:assert/strict'
import { test } from 'node:test'
import { failureReason } from '../lib/youtube.js'

test('failureReason keeps the last stderr lines', () => {
  const error = Object.assign(new Error('Command failed'), {
    stderr: '[youtube] 58mE7Vy1Xrc: Downloading webpage\nERROR: unable to download video data: HTTP Error 403: Forbidden\n'
  })
  assert.match(failureReason(error), /403/)
  assert.doesNotMatch(failureReason(error), /Downloading webpage/)
})

test('failureReason falls back to the message, then to a placeholder', () => {
  assert.equal(failureReason(new Error('spawn yt-dlp EACCES')), 'spawn yt-dlp EACCES')
  assert.equal(failureReason(undefined), 'unknown error')
  assert.equal(failureReason({}), 'unknown error')
})
