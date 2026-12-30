// مسار cookies يوتيوب + بروكسي yt-dlp، فوحدة صغيرة باش البلوجنات تستعملهم
// بلا ما تجرّ youtube-dl-exec كامل.
import { existsSync } from 'node:fs'
import { join } from 'node:path'

export function youtubeCookiesPath() {
  const fromEnv = process.env.YOUTUBE_COOKIES
  if (fromEnv && existsSync(fromEnv)) return fromEnv
  const local = join(process.cwd(), 'session', 'youtube-cookies.txt')
  return existsSync(local) ? local : null
}

// وسائط مشتركة لـ yt-dlp: cookies + proxy (إلى كانو مضبوطين).
export function ytdlpNetworkArgs() {
  const args = []
  const cookies = youtubeCookiesPath()
  if (cookies) args.push('--cookies', cookies)
  if (process.env.YTDLP_PROXY) args.push('--proxy', process.env.YTDLP_PROXY)
  return args
}
