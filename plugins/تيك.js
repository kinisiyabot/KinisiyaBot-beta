import { fetchTiktok, isTiktokUrl, tiktokCaption } from "../lib/tiktok.js";

let handler = async (m, { args, conn }) => {
    const url = args[0];
    if (!url) return m.reply("❌ ابعت رابط فيديو تيك توك.\nمثال: .تيك https://vm.tiktok.com/xxxx");
    if (!isTiktokUrl(url)) return m.reply("❌ هاد ماشي رابط تيك توك صحيح.");

    try {
        const info = await fetchTiktok(url);
        if (!info.video) return m.reply("❌ ما قدرتش نجيب الفيديو، تأكد من الرابط.");

        if (info.cover) {
            await conn.sendMessage(m.chat, { image: { url: info.cover }, caption: tiktokCaption(info) }, { quoted: m });
        }
        await conn.sendMessage(m.chat, { video: { url: info.video }, caption: "🎥 *الفيديو بدون علامة مائية*" }, { quoted: m });
        if (info.audio) {
            await conn.sendMessage(m.chat, { audio: { url: info.audio }, mimetype: "audio/mpeg" }, { quoted: m });
        }
    } catch (error) {
        console.error("TikTok download error:", error.message);
        m.reply("❌ تعذّر تحميل الفيديو، جرّب رابط آخر.");
    }
};

handler.help = ["تيك <رابط>"];
handler.tags = ["downloader"];
handler.command = ["تيك"];

export default handler;
