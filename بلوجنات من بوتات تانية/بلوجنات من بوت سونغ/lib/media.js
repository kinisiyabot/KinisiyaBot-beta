// yt-dlp and HTTP download helpers for the download section.
import { execFile } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'

const BUNDLED = path.join(process.cwd(), 'node_modules', 'youtube-dl-exec', 'bin', 'yt-dlp')

export const isUrl = (text = '') => /^https?:\/\//i.test(String(text).trim())

export function run(bin, args, timeout = 180000) {
    return new Promise((resolve, reject) => {
        execFile(bin, args, { timeout, maxBuffer: 1024 * 1024 * 40 }, (error, stdout, stderr) => {
            if (error) {
                error.stderr = String(stderr || '')
                reject(error)
                return
            }
            resolve({ stdout: String(stdout || ''), stderr: String(stderr || '') })
        })
    })
}

export async function ytdlp(args, timeout = 180000) {
    const candidates = [BUNDLED, 'yt-dlp'].filter((bin, index, all) => bin && all.indexOf(bin) === index)
    let lastError
    for (const bin of candidates) {
        try {
            return await run(bin, args, timeout)
        } catch (error) {
            lastError = error
            if (error.code !== 'ENOENT' && !/not found/i.test(String(error.message))) break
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

export const searchTarget = (input) => (isUrl(input) ? input : `ytsearch1:${input}`)
