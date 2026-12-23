// yt-dlp and HTTP download helpers for the download section.
import { execFile } from 'child_process'
import { createRequire } from 'module'
import fs from 'fs'
import os from 'os'
import path from 'path'

const require = createRequire(import.meta.url)

const BUNDLED = path.join(process.cwd(), 'node_modules', 'youtube-dl-exec', 'bin', 'yt-dlp')

export const isUrl = (text = '') => /^https?:\/\//i.test(String(text).trim())

export function run(bin, args, timeout = 180000) {
    const exec = (attempt) =>
        new Promise((resolve, reject) => {
            execFile(bin, args, { timeout, maxBuffer: 1024 * 1024 * 40 }, (error, stdout, stderr) => {
                if (error) {
                    // ZIP extractions drop the execute bit from bundled binaries.
                    if (error.code === 'EACCES' && attempt === 0) {
                        try {
                            fs.chmodSync(bin, 0o755)
                            resolve(exec(1))
                            return
                        } catch {}
                    }
                    error.stderr = String(stderr || '')
                    reject(error)
                    return
                }
                resolve({ stdout: String(stdout || ''), stderr: String(stderr || '') })
            })
        })
    return exec(0)
}

// ffmpeg-static ships a working binary with the project; yt-dlp needs its
// folder (not the file) to merge DASH/HLS formats.
export function ffmpegBin() {
    if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH
    try {
        const bin = require('ffmpeg-static')
        if (bin && fs.existsSync(bin)) return bin
    } catch {}
    return 'ffmpeg'
}

const ffprobeBin = () => {
    try {
        const mod = require('ffprobe-static')
        const bin = mod?.path || mod?.default?.path || mod
        if (typeof bin === 'string' && fs.existsSync(bin)) return bin
    } catch {}
    return ''
}

// yt-dlp looks for ffprobe next to ffmpeg, but the two npm packages live in
// different folders. One symlinked bin dir keeps both reachable.
export function ffmpegDir() {
    if (process.env.FFMPEG_DIR) return process.env.FFMPEG_DIR
    const ffmpeg = ffmpegBin()
    if (!ffmpeg || !fs.existsSync(ffmpeg)) return ''
    const probe = ffprobeBin()
    if (!probe) return path.dirname(ffmpeg)
    try {
        const dir = path.join(os.tmpdir(), 'kinisiya-ffmpeg', String(process.pid))
        fs.mkdirSync(dir, { recursive: true })
        for (const [name, target] of [['ffmpeg', ffmpeg], ['ffprobe', probe]]) {
            const link = path.join(dir, name)
            if (!fs.existsSync(link)) fs.symlinkSync(target, link)
        }
        return dir
    } catch {
        return path.dirname(ffmpeg)
    }
}

export const ffmpegArgs = () => {
    const dir = ffmpegDir()
    return dir ? ['--ffmpeg-location', dir] : []
}

// yt-dlp only auto-enables deno. The bot already runs on node, so hand that
// over explicitly: without a JS runtime YouTube hides most formats.
export const runtimeArgs = () => ['--js-runtimes', 'node']

// Optional escape hatch for hosts YouTube throttles (HTTP 403):
//   YTDLP_PROXY=http://user:pass@host:port
export const proxyArgs = () => {
    const proxy = process.env.YTDLP_PROXY || process.env.HTTPS_PROXY || ''
    return proxy ? ['--proxy', proxy] : []
}

// SoundCloud answers datacenter IPs that YouTube rejects; it is the audio
// fallback when the YouTube attempt fails.
export const soundcloudTarget = (input) => (isUrl(input) ? input : `scsearch5:${input}`)

export async function ytdlp(args, timeout = 180000) {
    const candidates = [BUNDLED, 'yt-dlp'].filter((bin, index, all) => bin && all.indexOf(bin) === index)
    let lastError
    const full = [...ffmpegArgs(), ...runtimeArgs(), ...proxyArgs(), ...args]
    for (const bin of candidates) {
        try {
            return await run(bin, full, timeout)
        } catch (error) {
            lastError = error
            // ffmpeg prints "ffprobe not found" in stderr, so only a real
            // spawn failure means the next candidate is worth trying.
            if (error.code !== 'ENOENT') break
        }
    }
    throw lastError || new Error('yt-dlp is not installed')
}

export const workDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'songs-'))

export function firstFile(dir) {
    const files = fs
        .readdirSync(dir)
        .filter((name) => !name.endsWith('.part') && !name.endsWith('.ytdl'))
        .map((name) => path.join(dir, name))
        .filter((file) => fs.statSync(file).isFile())
    return files.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size)[0] || null
}

export function cleanup(dir) {
    try {
        fs.rmSync(dir, { recursive: true, force: true })
    } catch {}
}

export const searchTarget = (input) => (isUrl(input) ? input : `ytsearch5:${input}`)

// YouTube sometimes answers 403 to datacenter IPs. A cookies file fixes that:
//   YT_COOKIES_FILE=/path/cookies.txt  (exported from a logged-in browser)
export function cookieArgs() {
    const file = process.env.YT_COOKIES_FILE || process.env.YT_COOKIES || ''
    return file && !file.includes('\n') ? ['--cookies', file] : []
}

export const mimeOf = (file = '') => {
    const ext = String(file).split('.').pop().toLowerCase()
    if (ext === 'm4a') return 'audio/mp4'
    if (ext === 'webm') return 'audio/webm'
    if (ext === 'mp3') return 'audio/mpeg'
    if (ext === 'ogg' || ext === 'opus') return 'audio/ogg'
    if (ext === 'mp4') return 'video/mp4'
    return 'application/octet-stream'
}

export const errorText = (error) => `${error?.message || ''}\n${error?.stderr || ''}`

// WhatsApp rejects media above ~16 MB, so oversized audio is re-encoded small.
export const MAX_SEND_BYTES = 15 * 1024 * 1024

export async function shrinkAudio(file, dir) {
    const out = path.join(dir, 'small.mp3')
    await run(ffmpegBin(), ['-y', '-i', file, '-vn', '-b:a', '64k', '-ac', '1', out], 120000)
    return out
}

export const isBlocked = (error) => /403|forbidden|sign in to confirm|cookies/i.test(errorText(error))

export const needsFfmpeg = (error) => /ffmpeg/i.test(errorText(error))

// One place for the user-facing reason, so every download command explains
// the same problems the same way.
export function downloadFailure(error) {
    if (/not installed|ENOENT/i.test(errorText(error))) return 'yt-dlp is not installed on the server.'
    if (isBlocked(error)) return 'YouTube blocked this server (403). Set YT_COOKIES_FILE to a cookies.txt exported from a logged-in browser.'
    if (needsFfmpeg(error)) return 'This video is HLS-only and needs ffmpeg on the server (pkg install ffmpeg / apt install ffmpeg).'
    return error?.message || String(error)
}
