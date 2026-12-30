// • Feature : TikTok download + search (نسخة الملفات + ffmpeg من كودك)
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import fetch from 'node-fetch';
import { fetchTiktok, isTiktokUrl, tiktokCaption } from '../lib/tiktok.js';

const execFileAsync = promisify(execFile);
const MAX_INPUT_MB = 500;
const MAX_SEND_MB = 60;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const tmpFile = (ext) => path.join(os.tmpdir(), `tt_${Date.now()}_${Math.random().toString(16).slice(2, 8)}.${ext}`);

async function downloadToFile(url, dest) {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(120000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(dest));
    return dest;
}

async function hasFfmpeg() {
    try {
        await execFileAsync('ffmpeg', ['-version'], { timeout: 10000 });
        return true;
    } catch {
        return false;
    }
}

// إعادة تغليف بلا فقدان جودة: كتصلح الطوابع الزمنية (moov atom) اللي كتخلي
// واتساب يقول "الفيديو غير قابل للتشغيل" فـ بزاف من فيديوهات تيك توك.
async function rewrap(input, output) {
    await execFileAsync(
        'ffmpeg',
        ['-y', '-fflags', '+genpts', '-i', input, '-c', 'copy', '-avoid_negative_ts', 'make_zero', '-movflags', '+faststart', output],
        { timeout: 300000, maxBuffer: 20 * 1024 * 1024 }
    );
    if (!fs.existsSync(output) || fs.statSync(output).size === 0) throw new Error('ffmpeg أنتج ملفاً فارغاً');
    return output;
}

async function compress(input, output, sizeMB) {
    const scale = sizeMB > 150 ? ['-vf', "scale='min(854,iw)':-2"] : sizeMB > 100 ? ['-vf', "scale='min(1280,iw)':-2"] : [];
    await execFileAsync(
        'ffmpeg',
        ['-y', '-fflags', '+genpts', '-i', input, ...scale, '-threads', '2', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '28',
            '-c:a', 'aac', '-b:a', '96k', '-avoid_negative_ts', 'make_zero', '-movflags', '+faststart', output],
        { timeout: 600000, maxBuffer: 20 * 1024 * 1024 }
    );
    if (!fs.existsSync(output) || fs.statSync(output).size === 0) throw new Error('ffmpeg أنتج ملفاً فارغاً');
    return output;
}

// كيرجع المسار اللي غادي نصيفطو. بلا ffmpeg كيرجع الملف الأصلي.
export async function prepareVideoFile(input) {
    const sizeMB = fs.statSync(input).size / (1024 * 1024);
    if (sizeMB > MAX_INPUT_MB) throw new Error(`الفيديو ${sizeMB.toFixed(0)}MB، كبير جداً`);

    const ffmpeg = await hasFfmpeg();
    if (!ffmpeg) return input;

    const out = tmpFile('mp4');
    try {
        return sizeMB > MAX_SEND_MB ? await compress(input, out, sizeMB) : await rewrap(input, out);
    } catch (e) {
        console.error('⚠️ [تيكتوك] ffmpeg فشل، كنصيفطو الملف الأصلي:', e.message.split('\n')[0]);
        try { fs.unlinkSync(out); } catch {}
        return input;
    }
}

// رابط بحث (video.play) هو ملف مباشر، ماشي رابط تيك توك: fetchTiktok عليه كيرجع
// بلا فيديو، فكانت النتائج كتطيح بلا حتى رسالة. كنفرّقو بيناتهم.
async function resolveTiktokInfo(url) {
    if (isTiktokUrl(url)) return fetchTiktok(url);
    return { video: url };
}

async function sendVideo(m, conn, url, providedInfo = null) {
    const info = providedInfo || (await resolveTiktokInfo(url));
    if (!info?.video) throw new Error('no video url');

    const input = tmpFile('mp4');
    let final = input;
    try {
        await downloadToFile(info.video, input);
        final = await prepareVideoFile(input);

        if (info.cover) {
            await conn.sendMessage(m.chat, { image: { url: info.cover }, caption: tiktokCaption(info) }, { quoted: m });
        }
        await conn.sendMessage(
            m.chat,
            { video: fs.readFileSync(final), mimetype: 'video/mp4', fileName: 'tiktok.mp4', caption: '🎥 *الفيديو بدون علامة مائية*' },
            { quoted: m }
        );
    } finally {
        for (const f of new Set([input, final])) setTimeout(() => fs.unlink(f, () => {}), 5000);
    }
}

const handler = async (m, { conn, args, usedPrefix, command }) => {
    const input = args.join(' ').trim();
    if (!input) {
        return conn.reply(
            m.chat,
            `[❗️] استخدم الأمر هكذا:\n${usedPrefix}${command} <رابط أو كلمة بحث>\nمثال: ${usedPrefix}${command} https://vm.tiktok.com/xxxx`,
            m
        );
    }

    if (isTiktokUrl(input)) {
        try {
            await conn.sendMessage(m.chat, { react: { text: '🔄', key: m.key } });
            await conn.reply(m.chat, '> ✎ ...جارٍ تحميل الفيديو.', m);
            await sendVideo(m, conn, input);
            await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });
        } catch (e) {
            console.error('tiktok download error:', e.message);
            await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
            await conn.reply(m.chat, '❌ تعذّر تحميل الفيديو، جرّب رابط آخر.', m);
        }
        return;
    }

    await conn.reply(m.chat, '⏳ جاري البحث في تيك توك ...', m);
    let videos = [];
    try {
        const res = await fetch(`${global.API_BASE}/api/v1/search/tiktok?text=${encodeURIComponent(input)}`, {
            signal: AbortSignal.timeout(20000),
        });
        const data = await res.json();
        videos = Array.isArray(data?.videos) ? data.videos : [];
    } catch (e) {
        console.error('tiktok search error:', e.message);
    }

    if (!videos.length) {
        return conn.reply(
            m.chat,
            `❌ البحث في تيك توك ما رجعش نتائج لـ "${input}".\n\n📎 ابعت رابط الفيديو مباشرة:\n${usedPrefix}${command} https://vm.tiktok.com/...`,
            m
        );
    }

    let sent = 0;
    for (const video of videos.slice(0, 3)) {
        const direct = video.play || video.url;
        if (!direct) continue;
        try {
            await sendVideo(m, conn, direct, {
                video: direct,
                cover: video.cover,
                title: video.title,
                author: video.author,
            });
            sent++;
        } catch (e) {
            console.error('tiktok send error:', e.message);
        }
    }

    if (!sent) {
        return conn.reply(
            m.chat,
            `❌ لقيت نتائج لـ "${input}" ولكن ما قدرتش نحمّل حتى فيديو منها.\n\n📎 ابعت رابط الفيديو مباشرة:\n${usedPrefix}${command} https://vm.tiktok.com/...`,
            m
        );
    }
};

handler.help = ['تيكتوك <رابط|كلمة>'];
handler.tags = ['downloader'];
handler.command = /^(تيكتوك|tiktok|توك)$/i;

export default handler;
