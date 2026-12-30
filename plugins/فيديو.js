import yts from 'yt-search';
import { youtubeVideoId, canonicalYoutubeUrl } from '../lib/youtube-id.js';
import * as pkg from '@whiskeysockets/baileys';
const { generateWAMessageFromContent, proto, prepareWAMessageMedia } = pkg;

let handler = async (m, { conn, text }) => {
  if (!text) return conn.sendMessage(
    m.chat,
    { text: '❌ ضع رابط أو اسم فيديو بعد الأمر\nمثال:\n.فيديو https://youtu.be/xxxx\nأو\n.فيديو اسم الأغنية' },
    { quoted: m }
  );

  try {
    let video, url;

    // ✅ لو الرابط مباشر
    if (text.includes("youtube.com") || text.includes("youtu.be")) {
      const id = youtubeVideoId(text);
      if (!id) throw new Error("❌ رابط يوتيوب غير صالح");
      let search = await yts({ videoId: id });
      if (!search) throw new Error("❌ لم أجد الفيديو");
      video = search;
      // رابط نظيف بلا ?si= باش الأزرار ما تفشلش
      url = canonicalYoutubeUrl(id);
    } else {
      // ✅ بحث بالكلمة
      let search = await yts(text);
      if (!search || !search.videos || !search.videos.length)
        return conn.sendMessage(m.chat, { text: "❌ لم أجد أي نتائج." }, { quoted: m });
      video = search.videos[0];
      url = video.url;
    }

    let caption = `
🎬 *العنوان:* ${video.title}
📺 *القناة:* ${video.author.name}
⏱ *المدة:* ${video.timestamp}
👁 *المشاهدات:* ${video.views.toLocaleString()}
🔗 *الرابط:* ${url}
`;

    // ✅ أزرار الجودة
    let buttons = [
      { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "144p", id: `.yt144 ${url}` }) },
      { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "240p", id: `.yt240 ${url}` }) },
      { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "360p", id: `.yt360 ${url}` }) },
      { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "480p", id: `.yt480 ${url}` }) },
      { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "720p", id: `.yt720 ${url}` }) },
      { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "1080p", id: `.yt1080 ${url}` }) },
      { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "2K", id: `.yt1440 ${url}` }) },
     { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "4K", id: `.yt4k ${url}` }) },
      { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "MP3 🩸", id: `.اغنيه ${url}` }) }
    ];

    // ✅ تجهيز الصورة
    let imgMsg = await prepareWAMessageMedia({ image: { url: video.thumbnail } }, { upload: conn.waUploadToServer });

    const message = {
      viewOnceMessage: {
        message: {
          interactiveMessage: proto.Message.InteractiveMessage.create({
            body: proto.Message.InteractiveMessage.Body.create({ text: caption }),
            footer: proto.Message.InteractiveMessage.Footer.create({ text: "اختر الجودة 👇" }),
            header: proto.Message.InteractiveMessage.Header.create({
              hasMediaAttachment: true,
              imageMessage: imgMsg.imageMessage
            }),
            nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({ buttons })
          })
        }
      }
    };

    const msg = generateWAMessageFromContent(m.chat, message, { userJid: m.sender });
    await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });

  } catch (e) {
    console.error(e);
    conn.sendMessage(m.chat, { text: "❌ حصل خطأ أثناء البحث أو جلب الفيديو." }, { quoted: m });
  }
};

handler.command = /^فيديو$/i;
export default handler;