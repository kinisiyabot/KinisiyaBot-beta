import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { ensureFfmpegBinaries } from "./ffmpeg.js";

const run = (args) =>
    new Promise((resolve, reject) => {
        const child = spawn("ffmpeg", args, { stdio: ["ignore", "ignore", "pipe"] });
        let stderr = "";
        child.stderr.on("data", (chunk) => (stderr += chunk));
        child.on("error", reject);
        child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(stderr.slice(-300) || `ffmpeg exited ${code}`))));
    });

/**
 * يحوّل أي صوت إلى OGG/Opus — الصيغة الوحيدة اللي واتساب كيشغّلها كرسالة صوتية (ptt).
 * إرسال mp3 بـ `ptt: true` كيرجع عند المستخدم «حدث خطأ أثناء التشغيل».
 * كيرجع null إلى فشل التحويل باش المستدعي يصيفطو كملف صوت عادي.
 */
export async function toVoiceNote(buffer) {
    if (!Buffer.isBuffer(buffer) || !buffer.length) return null;
    // يضمن وجود ffmpeg حتى لو نادانا بلوجن قبل _quickTest
    await ensureFfmpegBinaries().catch(() => {});

    const dir = mkdtempSync(join(tmpdir(), "kinisiya-voice-"));
    const input = join(dir, "in.audio");
    const output = join(dir, "out.ogg");
    try {
        writeFileSync(input, buffer);
        await run(["-y", "-i", input, "-vn", "-c:a", "libopus", "-b:a", "32k", "-ar", "48000", "-ac", "1", output]);
        const result = readFileSync(output);
        return result.length ? result : null;
    } catch {
        return null;
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

/**
 * يقصّ أول `seconds` من فيديو ويرجعه mp4 (فيديو + صوت).
 * نستخدمه قبل صناعة ملصق متحرك بصوته: ملصق واتساب محدود الحجم والمدة،
 * وتنزيل فيديو كامل (تيك توك) ثم تحويله كامل يفشل أو ياخد وقت طويل.
 */
export async function trimVideo(buffer, seconds = 6) {
    if (!Buffer.isBuffer(buffer) || !buffer.length) return null;
    await ensureFfmpegBinaries().catch(() => {});

    const dir = mkdtempSync(join(tmpdir(), "kinisiya-trim-"));
    const input = join(dir, "in.video");
    const output = join(dir, "out.mp4");
    try {
        writeFileSync(input, buffer);
        await run([
            "-y", "-i", input,
            "-t", String(seconds),
            // libx264 كيرفض الأبعاد الفردية (فيديوهات تيك توك العمودية بزاف
            // منها فردية) — كنقصّو لأقرب زوج.
            "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",
            "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-movflags", "+faststart",
            output,
        ]);
        const result = readFileSync(output);
        return result.length ? result : null;
    } catch {
        return null;
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

export async function sendVoiceNote(conn, jid, buffer, { quoted, mimetype = "audio/mpeg" } = {}) {
    const opus = await toVoiceNote(buffer);
    if (opus) {
        return conn.sendMessage(jid, { audio: opus, mimetype: "audio/ogg; codecs=opus", ptt: true }, { quoted });
    }
    // بلا ffmpeg: صوت عادي بلا ptt، واتساب كيشغّلو بلا مشاكل.
    return conn.sendMessage(jid, { audio: buffer, mimetype, ptt: false }, { quoted });
}
