// ملصق متحرك + الصوت ديالو فـ رسالة صوتية.
// واتساب ما كيدعمش الصوت داخل الملصق، لهذا كنصيفطو الملصق المتحرك
// ووراه الصوت مباشرة.
import { sticker } from '../lib/sticker.js';
import { toVoiceNote } from '../lib/audio.js';

const handler = async (m, { conn, usedPrefix, command }) => {
  const target = m.quoted ? m.quoted : m;
  const mimetype = target.mimetype || '';
  const isVideo = /video|gif/i.test(mimetype);
  const isImage = /image/i.test(mimetype);

  if (!isVideo && !isImage) {
    return m.reply(`⚠️ رُد على فيديو (أو صورة متحركة) بـ *${usedPrefix + command}*.\n\n📌 كنديرو ملصق متحرك + الصوت ديال الفيديو فـ رسالة صوتية.`);
  }

  await m.react('⌛');

  let buffer;
  try {
    buffer = await target.download();
  } catch (e) {
    await m.react('❌');
    return m.reply(`❌ ما قدرتش نحمّل الملف: ${e.message}`);
  }

  if (!buffer?.length) {
    await m.react('❌');
    return m.reply('❌ الملف خاوي، جرّب مرة أخرى.');
  }

  let sent = 0;

  try {
    const webp = await sticker(buffer, null, 'KINISIYA SOUND', '𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓');
    if (Buffer.isBuffer(webp) && webp.length) {
      await conn.sendMessage(m.chat, { sticker: webp }, { quoted: m });
      sent++;
    }
  } catch (e) {
    console.error(`⚠️ ستيك-صوتي: فشل الملصق: ${e.message}`);
  }

  if (isVideo) {
    try {
      const voice = await toVoiceNote(buffer);
      if (voice) {
        await conn.sendMessage(
          m.chat,
          { audio: voice, mimetype: 'audio/ogg; codecs=opus', ptt: true },
          { quoted: m }
        );
        sent++;
      }
    } catch (e) {
      console.error(`⚠️ ستيك-صوتي: فشل الصوت: ${e.message}`);
    }
  }

  await m.react(sent ? '✅' : '❌');
  if (!sent) return m.reply('❌ فشل التحويل، جرّب فيديو أقصر.');

  await conn.reply(
    m.chat,
    `✅ *تم!*\n🎬 ملصق ${isVideo ? 'متحرك' : 'ثابت'} + 🔊 الصوت فـ رسالة صوتية.\n\n> واتساب ما كيسمحش بالصوت داخل الملصق نفسه، لهذا كنصيفطو معاه.`,
    m
  );
};

handler.help = ['ستيك-صوتي (رد على فيديو)'];
handler.tags = ['sticker', 'tools'];
handler.command = /^(ستيك-صوتي|ستيكر-صوتي|ملصق-صوتي)$/i;

export default handler;
