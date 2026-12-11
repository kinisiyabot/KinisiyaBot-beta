// تفاصيل فيديو يوتيوب: يُستدعى من صفوف قائمة `.يوتيوب`
import yts from "yt-search";
import { quickReply, ctaUrl, sendButtons } from "../lib/buttons.js";

const handler = async (m, { conn, args, usedPrefix, command }) => {
    const url = args[0];
    if (!url) return m.reply(`❌ استخدمه هكذا: ${usedPrefix}${command} <رابط يوتيوب>`);

    let video = null;
    try {
        const search = await yts(url);
        video = search?.videos?.[0] || null;
    } catch (e) {
        console.error("youtube details error:", e.message);
    }
    if (!video) return m.reply("❌ ما لقيتش الفيديو، تأكد من الرابط.");

    const caption = [
        `🎬 *${video.title}*`,
        "",
        `👤 *القناة:* ${video.author?.name || "-"}`,
        `⏱ *المدة:* ${video.timestamp || "-"}`,
        `👁 *المشاهدات:* ${video.views ? video.views.toLocaleString("en-US") : "-"}`,
        `📅 *النشر:* ${video.ago || "-"}`,
        "",
        `🔗 ${video.url}`,
    ].join("\n");

    const buttons = [
        quickReply("🎧 صوت", `.ytmp3-128 ${video.url}`),
        quickReply("🎬 فيديو", `.yt360 ${video.url}`),
        ctaUrl("▶️ فتح في يوتيوب", video.url),
    ];

    try {
        await sendButtons(conn, m.chat, {
            image: video.thumbnail ? { url: video.thumbnail } : undefined,
            text: caption,
            footer: "اختر صيغة التحميل",
            buttons,
        }, { quoted: m });
    } catch (e) {
        console.error("youtube details send error:", e.message);
        await m.reply(caption);
    }
};

handler.help = ["تفاصيل <رابط>"];
handler.tags = ["downloader"];
handler.command = ["تفاصيل"];

export default handler;
