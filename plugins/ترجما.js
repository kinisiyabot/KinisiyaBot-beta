// ترجمة نص أو رسالة مردود عليها — MyMemory (بدون مفتاح).
import axios from 'axios';

const ARABIC = /[\u0600-\u06FF]/;
const LANGS = {
  ar: 'العربية', en: 'الإنجليزية', fr: 'الفرنسية', es: 'الإسبانية', de: 'الألمانية',
  tr: 'التركية', it: 'الإيطالية', pt: 'البرتغالية', ru: 'الروسية', nl: 'الهولندية',
  hi: 'الهندية', ja: 'اليابانية', ko: 'الكورية', zh: 'الصينية', ur: 'الأردية'
};

async function translate(text, target) {
  const { data } = await axios.get('https://api.mymemory.translated.net/get', {
    params: { q: text, langpair: `Autodetect|${target}` },
    timeout: 20000
  });

  const out = data?.responseData?.translatedText;
  if (!out || /MYMEMORY WARNING|INVALID/i.test(out)) throw new Error(data?.responseDetails || 'تعذرت الترجمة');
  return { text: out, from: data?.responseData?.detectedLanguage || 'auto' };
}

const handler = async (m, { conn, usedPrefix, command, text, args }) => {
  let body = (text || '').trim();
  const quoted = m.quoted?.text || m.quoted?.caption || '';
  if (!body && quoted) body = quoted.trim();

  if (!body) {
    return m.reply(
      `🌍 *الترجمة:*\n\n` +
      `• ${usedPrefix + command} <نص> — ترجمة تلقائية (عربي ↔ إنجليزي)\n` +
      `• ${usedPrefix + command} en <نص> — إلى الإنجليزية\n` +
      `• ${usedPrefix + command} fr <نص> — إلى الفرنسية\n` +
      `• رد على رسالة واكتب ${usedPrefix + command} لترجمتها\n\n` +
      `اللغات: ${Object.keys(LANGS).join(' · ')}`
    );
  }

  let target = ARABIC.test(body) ? 'en' : 'ar';
  const first = (args?.[0] || '').toLowerCase();
  if (LANGS[first]) {
    target = first;
    body = body.slice(args[0].length).trim();
  }

  if (!body) return m.reply('❌ اكتب النص اللي بغيتي تترجم.');
  if (body.length > 500) return m.reply('❌ النص طويل بزاف (الحد 500 حرف).');

  try {
    await m.react('🌍');
    const res = await translate(body, target);
    await m.react('✅');
    await conn.reply(
      m.chat,
      `🌍 *الترجمة* (${res.from} ➜ ${target})\n\n` +
      `📝 *الأصل:*\n${body}\n\n` +
      `✅ *الترجمة:*\n${res.text}\n\n` +
      `> 𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓`,
      m
    );
  } catch (e) {
    console.error(`⚠️ ترجما: ${e.message}`);
    await m.react('❌');
    await m.reply(`❌ فشلت الترجمة: ${e.message}`);
  }
};

handler.help = ['ترجما <نص>', 'ترجما <لغة> <نص>'];
handler.tags = ['tools'];
handler.command = /^(ترجما|ترجم|ترجمة)$/i;

export default handler;
