// • Feature : TikTok download + search
// • Developers : izana x radio
import fetch from "node-fetch";
import { fetchTiktok, isTiktokUrl, tiktokCaption } from "../lib/tiktok.js";

async function sendVideo(m, conn, url) {
    const info = await fetchTiktok(url);
    if (!info.video) throw new Error("no video url");
    if (info.cover) {
        await conn.sendMessage(m.chat, { image: { url: info.cover }, caption: tiktokCaption(info) }, { quoted: m });
    }
    await conn.sendMessage(m.chat, { video: { url: info.video }, caption: "🎥 *الفيديو بدون علامة مائية*" }, { quoted: m });
    if (info.audio) {
        await conn.sendMessage(m.chat, { audio: { url: info.audio }, mimetype: "audio/mpeg" }, { quoted: m });
    }
}

const handler = async (m, { conn, args, usedPrefix, command }) => {
    const input = args.join(" ").trim();
    if (!input) {
        return conn.reply(m.chat, `[❗️] استخدم الأمر هكذا:\n${usedPrefix}${command} <رابط أو كلمة بحث>\nمثال: ${usedPrefix}${command} eminem`, m);
    }

    if (isTiktokUrl(input)) {
        try {
            await conn.reply(m.chat, "⏳ جاري تحميل الفيديو ...", m);
            await sendVideo(m, conn, input);
        } catch (e) {
            console.error("tiktok download error:", e.message);
            await conn.reply(m.chat, "❌ تعذّر تحميل الفيديو، جرّب رابط آخر.", m);
        }
        return;
    }

    await conn.reply(m.chat, "⏳ جاري البحث في تيك توك ...", m);
    let videos = [];
    try {
        const res = await fetch(`${global.API_BASE}/api/v1/search/tiktok?text=${encodeURIComponent(input)}`, {
            signal: AbortSignal.timeout(20000),
        });
        const data = await res.json();
        videos = Array.isArray(data?.videos) ? data.videos : [];
    } catch (e) {
        console.error("tiktok search error:", e.message);
    }

    if (!videos.length) {
        return conn.reply(
            m.chat,
            `❌ البحث في تيك توك ما رجعش نتائج لـ "${input}".\n\n📎 ابعت رابط الفيديو مباشرة وكنحمّلو:\n${usedPrefix}${command} https://vm.tiktok.com/...`,
            m
        );
    }

    for (const video of videos.slice(0, 3)) {
        try {
            await sendVideo(m, conn, video.play || video.url);
        } catch (e) {
            console.error("tiktok send error:", e.message);
        }
    }
};

handler.help = ["تيكتوك <رابط|كلمة>"];
handler.tags = ["downloader"];
handler.command = /^(تيكتوك|tiktok|توك)$/i;

export default handler;
