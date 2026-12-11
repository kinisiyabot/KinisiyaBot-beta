import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { ensureFfmpegBinaries } from '../lib/ffmpeg.js'

test('ensureFfmpegBinaries reports whether ffmpeg/ffprobe are reachable', async () => {
  const found = await ensureFfmpegBinaries()
  assert.equal(typeof found.ffmpeg, 'boolean')
  assert.equal(typeof found.ffprobe, 'boolean')
  if (found.ffmpeg) assert.equal(spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status, 0)
  if (found.ffprobe) assert.equal(spawnSync('ffprobe', ['-version'], { stdio: 'ignore' }).status, 0)
})

test('the bundled ffmpeg really converts an image into a webp sticker', async (t) => {
  const found = await ensureFfmpegBinaries()
  if (!found.ffmpeg) return t.skip('ffmpeg is not available in this environment')

  const png = spawnSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'color=c=red:s=64x64:d=1', '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], { maxBuffer: 1 << 24 })
  assert.equal(png.status, 0)

  global.support = { ffmpeg: true, ffmpegWebp: true, ffprobe: true }
  const { sticker } = await import('../lib/sticker.js')
  const out = await sticker(png.stdout, null, 'kinisiya', 'bot')
  assert.ok(Buffer.isBuffer(out) && out.length > 0)
  assert.equal(out.subarray(0, 4).toString(), 'RIFF')
})
