import youtubedl from "youtube-dl-exec";
import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { youtubeCookiesPath } from "./youtube-cookies.js";

const require = createRequire(import.meta.url);

// A ZIP extraction can strip the execute bit; yt-dlp then fails silently
// (youtube-dl-exec resolves with no output), so probe it and say why.
function ytdlpBinary() {
    return join(process.cwd(), "node_modules", "youtube-dl-exec", "bin", "yt-dlp");
}

function unlockYtdlp() {
    const bin = ytdlpBinary();
    if (!existsSync(bin)) return;
    try {
        const probe = spawnSync(bin, ["--version"], { stdio: "ignore" });
        if (probe.status === 0) return;
        const { chmodSync } = require("node:fs");
        chmodSync(bin, 0o755);
    } catch {}
}

function ytdlpProblem() {
    const bin = ytdlpBinary();
    if (!existsSync(bin)) return "yt-dlp غير مثبت (npm install)";
    const probe = spawnSync(bin, ["--version"], { encoding: "utf8" });
    if (probe.error?.code === "EACCES" || probe.status === 126 || probe.status === 127) {
        return "yt-dlp ما قدرش يتنفّذ (صلاحية التنفيذ): chmod +x node_modules/youtube-dl-exec/bin/yt-dlp";
    }
    return null;
}

// yt-dlp only auto-detects deno, and it looks for ffprobe next to ffmpeg.
// ffmpeg-static/ffprobe-static ship with the bot, so point it there.
function toolchain() {
    const flags = { jsRuntimes: "node" };
    try {
        const ffmpeg = require("ffmpeg-static");
        if (ffmpeg && existsSync(ffmpeg)) flags.ffmpegLocation = dirname(ffmpeg);
    } catch {}
    return flags;
}

// YouTube answers 403 to many datacenter IPs. SoundCloud serves the same song,
// so an audio request still succeeds by looking the title up first.
async function downloadFromSoundcloud(title) {
    const yts = (await import("yt-search")).default;
    const found = await yts(title);
    const name = found?.videos?.[0]?.title || found?.title;
    if (!name) throw new Error("ما لقيتش الأغنية فـ SoundCloud");
    return { target: `scsearch1:${name}`, label: name };
}

// واتساب كيرفض الملفات الكبيرة؛ كنوقفو قبل ما نحمّلو شي حاجة ضخمة.
const MAX_FILESIZE = "60M";

// yt-dlp's --audio-format accepts codec names, not containers.
const AUDIO_TARGET = { ogg: "vorbis", webm: "opus" };

// yt-dlp errors carry the real cause in stderr; keep the last lines for the chat.
export function failureReason(error) {
    const text = String(error?.stderr || error?.message || "").trim();
    if (!text) return "unknown error";
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const errors = lines.filter((l) => /error/i.test(l));
    const picked = (errors.length ? errors : lines).slice(-2).join(" | ");
    return (picked || text).slice(0, 200);
}

const AUDIO_MIME = {
    m4a: "audio/mp4",
    mp3: "audio/mpeg",
    flac: "audio/flac",
    wav: "audio/wav",
    webm: "audio/webm",
    ogg: "audio/ogg",
    opus: "audio/ogg",
};

// WhatsApp rejects media above ~16 MB, so lossless output is re-encoded.
const MAX_SEND = 15 * 1024 * 1024;

async function shrink(file, dir) {
    const { execFile } = await import("node:child_process");
    let ffmpeg = "ffmpeg";
    try {
        ffmpeg = require("ffmpeg-static") || ffmpeg;
    } catch {}
    const out = join(dir, "media.mp3");
    await new Promise((resolve, reject) => {
        execFile(ffmpeg, ["-y", "-i", file, "-vn", "-b:a", "128k", out], { timeout: 180000 }, (error) =>
            error ? reject(error) : resolve()
        );
    });
    return readFile(out);
}

// يوتيوب كيحظر التحميل من IP ديال السيرفرات بلا تسجيل دخول.
// إلى حطيتي ملف cookies (Netscape) فـ session/youtube-cookies.txt ولا فـ
// YOUTUBE_COOKIES، التحميل كيخدم. (التعريف فـ lib/youtube-cookies.js)
export { youtubeCookiesPath } from "./youtube-cookies.js";

// كل محاولة فاشلة كتتكتب هنا، باش نعرفو السبب الحقيقي من السيرفر.
export function youtubeDebugLog(entry) {
    try {
        const dir = join(process.cwd(), "session");
        mkdirSync(dir, { recursive: true });
        appendFileSync(join(dir, "youtube-debug.log"), `${new Date().toISOString()} ${JSON.stringify(entry).slice(0, 3000)}\n`);
    } catch {}
}

export const YOUTUBE_HINT =
    "💡 يوتيوب كيحجب IP ديال السيرفر. الحل: صدّر cookies ديال يوتيوب وحطهم فـ session/youtube-cookies.txt (ولا YOUTUBE_COOKIES=/path)، ولا حط YTDLP_PROXY=http://user:pass@host:port";

export function youtubeFailureText(reason, { cookies = false } = {}) {
    const head = cookies
        ? "تعذّر تحضير الملف (محمي أو كبير)"
        : "يوتيوب رفض التحميل من سيرفر البوت";
    const blocked = /40[13]|not a bot|sign in|cookies|empty|forbidden/i.test(String(reason || ""));
    return `${head} — ${reason}` + (blocked && !cookies ? `\n${YOUTUBE_HINT}` : "");
}

export const isYoutubeUrl = (text = "") => /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(String(text).trim());

/**
 * تحميل محلي عبر yt-dlp — خدمة /api/v1/download/YTDL ترجع «فشلت جميع المصادر»
 * لكل فيديو، فما بقاش فيها فايدة.
 */
export async function downloadYoutube(url, { type = "audio", quality = "mp3", bitrate } = {}) {
    unlockYtdlp();
    const dir = await mkdtemp(join(tmpdir(), "kinisiya-yt-"));
    let source = null;
    const output = join(dir, "media.%(ext)s");
    const base = {
        output,
        noWarnings: true,
        noPlaylist: true,
        maxFilesize: MAX_FILESIZE,
        noCheckCertificates: true,
        retries: 3,
        // الويب العادي كيطلب PO token وكيرجع 403 من سيرفرات الاستضافة.
        // android_vr/mweb كيخدمو بلا توكن، وweb_embedded كيبقى آخر حل.
        extractorArgs: "youtube:player_client=android_vr,mweb,web_embedded,tv",
    };
    const cookies = youtubeCookiesPath();
    if (cookies) base.cookies = cookies;
    if (process.env.YTDLP_PROXY) base.proxy = process.env.YTDLP_PROXY;
    const tools = toolchain();

    const audioFormat = (quality) => AUDIO_TARGET[quality] || quality || "mp3";
    const read = async () => (await readdir(dir)).filter((name) => name.startsWith("media."));

    try {
        if (type === "audio") {
            const converted = { ...base, ...tools, extractAudio: true, audioFormat: audioFormat(quality), audioQuality: bitrate || 0 };
            // Last resort: the untouched audio stream, which needs no ffmpeg.
            const raw = { ...base, ...tools, format: "bestaudio/b" };
            const attempt = async (target, options) => {
                try {
                    await youtubedl(target, options, { timeout: 240000 });
                } catch (error) {
                    if (!(await read()).length) throw error;
                }
            };
            const steps = [
                () => attempt(url, converted),
                async () => {
                    const { target, label } = await downloadFromSoundcloud(url);
                    delete base.noPlaylist;
                    await attempt(target, converted);
                    source = label;
                },
                () => attempt(url, raw),
                async () => {
                    const { target, label } = await downloadFromSoundcloud(url);
                    delete base.noPlaylist;
                    await attempt(target, raw);
                    source = label;
                },
            ];
            let lastError = null;
            for (const step of steps) {
                try {
                    await step();
                } catch (error) {
                    lastError = error;
                    continue;
                }
                if ((await read()).length) break;
            }
            if (!(await read()).length) {
                const reason = lastError ? failureReason(lastError) : ytdlpProblem() || "ما لقيناش الملف (حجم كبير أو الفيديو محمي)";
                throw new Error(youtubeFailureText(reason, { cookies }));
            }
        } else {
            const height = Number(quality) || 360;
            // واتساب كيشغّل H.264 فقط؛ VP9/AV1 كيرجع "الفيديو غير قابل للتشغيل".
            // كنفضّلو avc مع بديل عادي إلى ما كانش.
            const format = [
                `bv*[height<=${height}][vcodec^=avc]+ba[ext=m4a]`,
                `b[height<=${height}][vcodec^=avc]`,
                `bv*[height<=${height}]+ba`,
                `b[height<=${height}]`,
                `b`,
            ].join("/");
            await youtubedl(
                url,
                {
                    ...base,
                    ...tools,
                    format,
                    mergeOutputFormat: "mp4",
                },
                { timeout: 300000 }
            );
        }

        const files = await read();
        if (!files.length) {
            throw new Error(
                cookies
                    ? "ما قدرناش نحضّرو الملف (حجم كبير أو الفيديو محمي)"
                    : "يوتيوب كيرفض التحميل من سيرفر البوت. حط ملف session/youtube-cookies.txt باش يخدم."
            );
        }

        const file = files[0];
        let ext = file.split(".").pop().toLowerCase();
        let buffer = await readFile(join(dir, file));
        if (type === "audio" && buffer.length > MAX_SEND) {
            buffer = await shrink(join(dir, file), dir);
            ext = "mp3";
        }
        // الفيديو ما كنضغطوهش: إلى فات الحد كنقولوها بصراحة قبل ما نبعثو
        // ملف واتساب غادي يرفضو.
        if (type === "video" && buffer.length > MAX_SEND) {
            const mb = (buffer.length / (1024 * 1024)).toFixed(1);
            throw new Error(`الملف النهائي ${mb}MB أكبر من حد واتساب (15MB) — جرّب جودة أقل (yt480/yt360)`);
        }
        return {
            buffer,
            ext,
            mimetype: AUDIO_MIME[ext] || (type === "video" ? "video/mp4" : "audio/mpeg"),
            title: source || file.replace(/^media\./, "").replace(/\.[^.]+$/, ""),
        };
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
}
