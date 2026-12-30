// مستخرج إيديتات الأنمي — نسخة yt-dlp (كود MEKA مُكيّف على هاد البوت).
// المتطلبات: ffmpeg (لدمج الصوت مع الصورة) — yt-dlp كيجي مع youtube-dl-exec.
import { execFile } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { ytdlpNetworkArgs } from '../lib/youtube-cookies.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUNDLED_YTDLP = path.join(__dirname, '..', 'node_modules', 'youtube-dl-exec', 'bin', 'yt-dlp');

const SEARCH_TIMEOUT = 45000;
const DOWNLOAD_TIMEOUT = 120000;
const MAX_SIZE = '50M';

function runOnce(bin, args, timeout) {
    return new Promise((resolve, reject) => {
        execFile(bin, args, { timeout, maxBuffer: 1024 * 1024 * 30 }, (err, stdout, stderr) => {
            if (err) {
                err.stderr = stderr;
                return reject(err);
            }
            resolve(stdout);
        });
    });
}

// يجرّب yt-dlp المرفق مع المشروع، ثم اللي فـ PATH، ثم python -m yt_dlp.
export async function ytdlp(args, timeout, runner = runOnce) {
    const attempts = [];
    if (fs.existsSync(BUNDLED_YTDLP)) attempts.push([BUNDLED_YTDLP, args]);
    attempts.push(['yt-dlp', args]);
    for (const py of ['python3', 'python']) attempts.push([py, ['-m', 'yt_dlp', ...args]]);

    let lastErr;
    for (const [bin, argv] of attempts) {
        try {
            return await runner(bin, argv, timeout);
        } catch (e) {
            lastErr = e;
            if (e.code !== 'ENOENT') throw e;
        }
    }
    const err = new Error('yt-dlp غير مثبّت');
    err.code = 'NO_YTDLP';
    throw lastErr || err;
}

export function buildQuery(rawQuery) {
    if (/زورو|zoro/i.test(rawQuery)) return 'roronoa zoro anime edit japanese sound shorts';
    if (/لوفي|luffy/i.test(rawQuery)) return 'monkey d luffy anime edit japanese audio shorts';
    if (/مارين|marin/i.test(rawQuery)) return 'marin kitagawa anime edit jp sound shorts';
    return `${rawQuery} anime edit jp sound japanese amv shorts`;
}

async function searchVideos(query) {
    const out = await ytdlp(
        ['--flat-playlist', '--no-warnings', ...ytdlpNetworkArgs(), '-J', `ytsearch25:${query}`],
        SEARCH_TIMEOUT,
    );
    const data = JSON.parse(out);
    const entries = Array.isArray(data.entries) ? data.entries : [];
    return entries.filter((e) => e && e.id && e.live_status !== 'is_live');
}

export function pickVideo(entries) {
    if (!entries?.length) return null;
    const withDur = entries.filter((e) => typeof e.duration === 'number');
    const perfect = withDur.filter((e) => e.duration >= 20 && e.duration <= 30);
    const near = withDur.filter((e) => e.duration >= 15 && e.duration <= 40);
    const pool = perfect.length ? perfect : near.length ? near : entries;
    return pool[Math.floor(Math.random() * Math.min(pool.length, 10))];
}

async function downloadVideo(id, dest) {
    const url = `https://www.youtube.com/watch?v=${id}`;
    const fmt = 'bv*[vcodec^=avc][height<=720]+ba[ext=m4a]/b[height<=720]/bv*+ba/b';
    const base = [
        '--no-playlist',
        '--no-warnings',
        ...ytdlpNetworkArgs(),
        '--force-overwrites',
        '--max-filesize', MAX_SIZE,
        '-f', fmt,
        '--merge-output-format', 'mp4',
        '-o', dest,
    ];

    const attempts = [
        ['--js-runtimes', 'node', ...base, url],
        [...base, url],
        ['--js-runtimes', 'node', '--extractor-args', 'youtube:player_client=mweb,web_safari', ...base, url],
    ];

    let lastErr;
    for (const a of attempts) {
        try {
            await ytdlp(a, DOWNLOAD_TIMEOUT);
            if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return;
            lastErr = new Error('الملف لم يُحمَّل أو فارغ');
        } catch (e) {
            lastErr = e;
            if (e.code === 'NO_YTDLP') throw e;
            const tail = String(e.stderr || e.message).split('\n').filter(Boolean).slice(-2).join(' | ');
            console.error('⚠️ [ايديت] محاولة تحميل فشلت:', tail);
        }
    }
    throw lastErr;
}

const handler = async (m, { conn, args, usedPrefix, command }) => {
    const rawQuery = (args || []).join(' ').trim();
    if (!rawQuery) {
        return conn.reply(
            m.chat,
            `🎬 *مستخرج الإيديتات (20-30s)*\n\nاكتب اسم الشخصية بعد الأمر.\n\n*أمثلة:*\n🔹 ${usedPrefix}${command} زورو\n🔹 ${usedPrefix}${command} لوفي\n🔹 ${usedPrefix}${command} غوكو`,
            m
        );
    }

    let statusKey = null;
    let tempPath = null;
    let step = 'init';

    try {
        await conn.sendMessage(m.chat, { react: { text: '❄️', key: m.key } });
        const status = await conn.sendMessage(m.chat, { text: `*❄️ جاري البحث عن إيديت لـ (${rawQuery}) ..*` }, { quoted: m });
        statusKey = status?.key || null;

        step = 'search';
        const entries = await searchVideos(buildQuery(rawQuery));
        const selected = pickVideo(entries);

        if (!selected) {
            await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
            const text = `❌ تعذر العثور على إيديت مناسب لـ (${rawQuery}). جرّب الاسم بالإنجليزية.`;
            return statusKey
                ? conn.sendMessage(m.chat, { text, edit: statusKey })
                : conn.reply(m.chat, text, m);
        }

        step = 'download';
        tempPath = path.join(os.tmpdir(), `kin_edit_${Date.now()}.mp4`);
        await downloadVideo(selected.id, tempPath);

        if (statusKey) await conn.sendMessage(m.chat, { text: '*تم استخراج الإيديت بنجاح ✅*', edit: statusKey });

        const dur = typeof selected.duration === 'number' ? `${Math.round(selected.duration)} ثانية` : 'غير معروفة';
        const bot = global.botname || global.nameqr || 'KINISIYA BOT';
        const caption =
            `🎬 *[ تم استخراج الإيديت بنجاح — ${bot} ]* 🎬\n\n` +
            `> 🔍 *البحث :* \`${rawQuery}\`\n` +
            `> ⏱️ *المدة :* \`${dur}\`\n` +
            `> 🎞️ *العنوان :* ${selected.title || '—'}\n` +
            `> 🔗 https://youtu.be/${selected.id}`;

        step = 'send';
        await conn.sendMessage(m.chat, { video: { url: tempPath }, caption, mimetype: 'video/mp4' }, { quoted: m });
        await conn.sendMessage(m.chat, { react: { text: '🎬', key: m.key } });
    } catch (err) {
        console.error(`❌ خطأ في أمر ايديت (${step}):`, err.message);
        try {
            await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
            const text =
                err.code === 'NO_YTDLP'
                    ? '*❌ yt-dlp غير مثبّت على السيرفر.*'
                    : /ffmpeg|merge/i.test(String(err.stderr || err.message))
                      ? '*❌ خاص ffmpeg باش ندمجو الصوت مع الصورة.*\n`pkg install ffmpeg`'
                      : '*❌ فشل استخراج الإيديت، حاول مرة أخرى بعد قليل.*';
            if (statusKey) await conn.sendMessage(m.chat, { text, edit: statusKey });
            else await conn.reply(m.chat, text, m);
        } catch {}
    } finally {
        if (tempPath) setTimeout(() => fs.unlink(tempPath, () => {}), 3000);
    }
};

handler.help = ['ايديت'];
handler.tags = ['downloader'];
handler.command = /^ايديت$/i;

export default handler;
