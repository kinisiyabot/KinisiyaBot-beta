// حزمة ملصقات كاملة (30 ملصق) دفعة واحدة بدل واحد واحد.
import axios from 'axios';
import { searchImages } from '../lib/images.js';
import { sticker } from '../lib/sticker.js';

const PACK_SIZE = 30;
const CONCURRENCY = 4;

const handler = async (m, { conn, usedPrefix, command, text }) => {
  const query = (text || '').trim();
  if (!query) {
    return m.reply(`⚠️ اكتب الموضوع اللي بغيتي الحزمة ديالو.\n\nمثال:\n*${usedPrefix + command} أنمي*\n*${usedPrefix + command} غون*\n\n📦 الحزمة = ${PACK_SIZE} ملصق مرة واحدة.`);
  }

  await m.react('⌛');
  await conn.reply(m.chat, `> 📦 *جاري تحضير حزمة ${PACK_SIZE} ملصق لـ "${query}"...*\n> ⏳ يمكن ياخد شي دقيقة.`, m);

  const images = await searchImages(query, PACK_SIZE).catch((e) => {
    console.error(`⚠️ حزمة: فشل جلب الصور: ${e.message}`);
    return [];
  });

  if (!images.length) {
    await m.react('❌');
    return m.reply(`❌ ما لقيتش صور لـ *"${query}"*.`);
  }

  const pack = [];
  let cursor = 0;

  const worker = async () => {
    while (cursor < images.length) {
      const url = images[cursor++];
      try {
        const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 10000 });
        const webp = await sticker(Buffer.from(res.data), null, 'KINISIYA PACK', '𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓');
        if (Buffer.isBuffer(webp) && webp.length) pack.push(webp);
      } catch (e) {
        console.error(`⚠️ حزمة: فشل ملصق: ${e.message}`);
      }
    }
  };

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  if (!pack.length) {
    await m.react('❌');
    return m.reply('❌ فشل تحويل الصور لملصقات، جرّب كلمة أخرى.');
  }

  for (const webp of pack) {
    try {
      await conn.sendMessage(m.chat, { sticker: webp });
    } catch (e) {
      console.error(`⚠️ حزمة: فشل الإرسال: ${e.message}`);
    }
  }

  await m.react('✅');
  await conn.reply(m.chat, `✅ *الحزمة جاهزة!*\n📦 *الموضوع:* ${query}\n🖼 *عدد الملصقات:* ${pack.length}/${PACK_SIZE}`, m);
};

handler.help = ['حزمة <الموضوع>'];
handler.tags = ['sticker', 'tools'];
handler.command = /^(حزمة|حزمه|باك|باكيج)$/i;

export default handler;
