import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { existsSync } from 'node:fs'
import {
    cookieArgs,
    downloadFailure,
    ffmpegBin,
    ffmpegDir,
    isUrl,
    mimeOf,
    needsFfmpeg,
    searchTarget,
    soundcloudTarget,
} from '../lib/../بلوجنات من بوتات تانية/بلوجنات من بوت سونغ/lib/media.js'

const SONGS = join(process.cwd(), 'بلوجنات من بوتات تانية', 'بلوجنات من بوت سونغ')

test('mimeOf maps the formats yt-dlp can produce', () => {
    assert.equal(mimeOf('/tmp/a.m4a'), 'audio/mp4')
    assert.equal(mimeOf('/tmp/a.webm'), 'audio/webm')
    assert.equal(mimeOf('/tmp/a.mp4'), 'video/mp4')
    assert.equal(mimeOf('/tmp/a.mp3'), 'audio/mpeg')
    assert.equal(mimeOf('/tmp/a.unknown'), 'application/octet-stream')
})

test('download failures are explained in one place', () => {
    const blocked = Object.assign(new Error('Command failed'), { stderr: 'HTTP Error 403: Forbidden' })
    assert.match(downloadFailure(blocked), /403/)
    assert.match(downloadFailure(new Error('m3u8 detected but ffmpeg could not be found')), /ffmpeg/)
    assert.match(downloadFailure(Object.assign(new Error('spawn yt-dlp ENOENT'), { code: 'ENOENT' })), /not installed/)
    assert.equal(downloadFailure(new Error('boom')), 'boom')
    assert.equal(needsFfmpeg(new Error('ffmpeg missing')), true)
})

test('cookies are only passed when a file is configured', () => {
    const before = process.env.YT_COOKIES_FILE
    delete process.env.YT_COOKIES_FILE
    assert.deepEqual(cookieArgs(), [])
    process.env.YT_COOKIES_FILE = '/tmp/cookies.txt'
    assert.deepEqual(cookieArgs(), ['--cookies', '/tmp/cookies.txt'])
    if (before === undefined) delete process.env.YT_COOKIES_FILE
    else process.env.YT_COOKIES_FILE = before
})

test('a search term becomes a ytsearch target, a url is left alone', () => {
    assert.equal(searchTarget('lofi beats'), 'ytsearch5:lofi beats')
    assert.equal(soundcloudTarget('lofi beats'), 'scsearch5:lofi beats')
    assert.equal(soundcloudTarget('https://soundcloud.com/a/b'), 'https://soundcloud.com/a/b')
    assert.equal(searchTarget('https://youtu.be/abc'), 'https://youtu.be/abc')
    assert.equal(isUrl('https://tiktok.com/x'), true)
    assert.equal(isUrl('lofi'), false)
})

test('ffmpeg comes from the bundled static build', () => {
    const bin = ffmpegBin()
    assert.ok(bin.includes('ffmpeg-static') || bin === 'ffmpeg')
    const dir = ffmpegDir()
    assert.ok(dir === '' || existsSync(dir))
})

test('the media helper lives inside the songs folder', () => {
    assert.ok(SONGS.endsWith('بلوجنات من بوت سونغ'))
})
