import youtubedl from "youtube-dl-exec";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// واتساب كيرفض الملفات الكبيرة؛ كنوقفو قبل ما نحمّلو شي حاجة ضخمة.
const MAX_FILESIZE = "60M";

const AUDIO_MIME = {
    mp3: "audio/mpeg",
    flac: "audio/flac",
    wav: "audio/wav",
    webm: "audio/webm",
    ogg: "audio/ogg",
};

// يوتيوب كيحظر التحميل من IP ديال السيرفرات بلا تسجيل دخول.
// إلى حطيتي ملف cookies (Netscape) فـ session/youtube-cookies.txt ولا فـ
// YOUTUBE_COOKIES، التحميل كيخدم.
export function youtubeCookiesPath() {
    const fromEnv = process.env.YOUTUBE_COOKIES;
    if (fromEnv && existsSync(fromEnv)) return fromEnv;
    const local = join(process.cwd(), "session", "youtube-cookies.txt");
    return existsSync(local) ? local : null;
}

export const isYoutubeUrl = (text = "") => /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(String(text).trim());

/**
 * تحميل محلي عبر yt-dlp — خدمة /api/v1/download/YTDL ترجع «فشلت جميع المصادر»
 * لكل فيديو، فما بقاش فيها فايدة.
 */
export async function downloadYoutube(url, { type = "audio", quality = "mp3", bitrate } = {}) {
    const dir = await mkdtemp(join(tmpdir(), "kinisiya-yt-"));
    const output = join(dir, "media.%(ext)s");
    const base = {
        output,
        noWarnings: true,
        noPlaylist: true,
        maxFilesize: MAX_FILESIZE,
        noCheckCertificates: true,
        retries: 3,
    };
    const cookies = youtubeCookiesPath();
    if (cookies) base.cookies = cookies;

    try {
        if (type === "audio") {
            await youtubedl(url, { ...base, extractAudio: true, audioFormat: quality, audioQuality: bitrate || 0 }, { timeout: 240000 });
        } else {
            const height = Number(quality) || 360;
            await youtubedl(
                url,
                {
                    ...base,
                    format: `bv*[height<=${height}][ext=mp4]+ba[ext=m4a]/b[height<=${height}]/b`,
                    mergeOutputFormat: "mp4",
                },
                { timeout: 300000 }
            );
        }

        const files = (await readdir(dir)).filter((name) => name.startsWith("media."));
        if (!files.length) {
            throw new Error(
                cookies
                    ? "ما قدرناش نحضّرو الملف (حجم كبير أو الفيديو محمي)"
                    : "يوتيوب كيرفض التحميل من سيرفر البوت. حط ملف session/youtube-cookies.txt باش يخدم."
            );
        }

        const file = files[0];
        const ext = file.split(".").pop().toLowerCase();
        const buffer = await readFile(join(dir, file));
        return {
            buffer,
            ext,
            mimetype: AUDIO_MIME[ext] || (type === "video" ? "video/mp4" : "audio/mpeg"),
            title: file.replace(/^media\./, "").replace(/\.[^.]+$/, ""),
        };
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
}
