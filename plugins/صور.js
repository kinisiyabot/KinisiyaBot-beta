import axios from 'axios';
import * as baileys from '@whiskeysockets/baileys';
const { prepareWAMessageMedia, generateWAMessageFromContent, proto } = baileys;

// 🔮 الشخصيات العربية ⇢ الإنجليزية
const charactersMap = {
  "غوجو": "Gojo Satoru",
  "كانيكي": "Kaneki Ken",
  "اليا": "Alia",
  "سوكونا": "Sukuna",
  "الاستور": "Alastor",
  "انيا": "Anya Forger",
  "ميكاسا": "Mikasa Ackerman",
  "ارمين": "Armin from anime aot",
  "ايرين": "Eren Yeager",
  "ايتادوري": "Itadori Yuji",
  "كيرا": "Light Yagami",
  "ماكيما": "Makima",
  "باور": "Power",
  "دينجي": "Denji",
  "زورو": "Roronoa Zoro",
  "لوفي": "Monkey D. Luffy",
  "ناروتو": "Naruto Uzumaki",
  "ساسكي": "Sasuke Uchiha",
  "ايتاتشي": "Itachi Uchiha",
  "ريم": "Rem",
  "ايميليا": "Emilia",
  "ليفاي": "Levi Ackerman",
  "تانجيرو": "Tanjiro Kamado",
  "نيزوكو": "Nezuko Kamado"
};

// 🖼️ تجهيز الصور
async function createImageMessage(conn, url) {
  if (!url || typeof url !== "string" || !url.startsWith("http")) return null;
  const media = await prepareWAMessageMedia(
    { image: { url } },
    { upload: conn.waUploadToServer }
  );
  return media.imageMessage || null;
}

// 🔍 البحث والإرسال
async function searchCharacter(m, conn, englishName, displayName) {
  await m.react("⌛"); // قبل العملية
  await conn.reply(m.chat, `> ⏳ جاري البحث عن صور *${displayName}* بجودة 4K...`, m);

  const searchTerm = `${englishName} 4K anime icon 1:1`;
  let images = [];

  try {
    const res = await axios.get('' + global.API_BASE + '/api/v1/search/pinterest', {
      params: { query: searchTerm }
    });
    images = res.data.pins?.map(pin => pin.image).filter(Boolean).slice(0, 10);
  } catch (e) {
    console.error(`⚠️ خطأ في API: ${e.message}`);
  }

  if (!images || images.length === 0) {
    await m.react("❌");
    return m.reply(`❌ لم يتم العثور على نتائج لـ *${displayName}*.`);
  }

  // إرسال الصور واحدة واحدة: الكاروسيل كان يفشل بـ bad-request فيسقط إلى
  // نص فقط، فلا تصل أي صورة.
  let sent = 0;
  for (const imageUrl of images.slice(0, 5)) {
    try {
      await conn.sendMessage(
        m.chat,
        { image: { url: imageUrl }, caption: `🔎 *${displayName}* - 📸 ${++sent}\n🔗 ${imageUrl}` },
        { quoted: m }
      );
    } catch (e) {
      console.error(`⚠️ فشل إرسال صورة: ${e.message}`);
    }
  }

  if (!sent) {
    await m.react("❌");
    return m.reply(`❌ الصور موجودة لكن فشل إرسالها، جرّب مرة أخرى.`);
  }
  await m.react("✅");
}

// 📝 الهاندر لكل شخصية عربية
let handler = async (m, { command, args, conn, usedPrefix }) => {
  // `.صور <اسم>` أو أمر مباشر باسم الشخصية
  const displayName = command === "صور" ? String(args[0] || "").trim() : command;

  if (!displayName) {
    return m.reply(
      `🖼️ *اختر شخصية:*\n${Object.keys(charactersMap).join(" • ")}\n\n📘 مثال: ${usedPrefix}صور غوجو`
    );
  }

  const englishName =
    charactersMap[displayName] ||
    (Object.values(charactersMap).includes(displayName) ? displayName : null);

  if (!englishName) {
    return m.reply(`❌ ما لقيتش "${displayName}".\n\nالشخصيات: ${Object.keys(charactersMap).join(" • ")}`);
  }
  await searchCharacter(m, conn, englishName, displayName);
};

// ✅ حط كل أسماء الشخصيات العربية كأوامر
handler.command = ["صور", ...Object.keys(charactersMap)];
handler.help = Object.keys(charactersMap);
handler.tags = ['anime'];
handler.register = true;

export default handler;