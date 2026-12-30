// ملصق متحرك + الصوت ديالو فـ رسالة صوتية.
// واتساب ما كيدعمش الصوت داخل الملصق، لهذا كنصيفطو الملصق المتحرك
// ووراه الصوت مباشرة. كيخدم بجوج:
//   • بالرد على فيديو: كياخد الفيديو ويقصّ أول 6 ثواني.
//   • بالاسم فقط (بحال «ستيك» و«حزمة»): كيقلب على فيديو بصوت فـ تيك توك.
import axios from 'axios';
import { sticker } from '../lib/sticker.js';
import { toVoiceNote, trimVideo } from '../lib/audio.js';
import { fetchTiktok, isTiktokUrl, searchTiktok } from '../lib/tiktok.js';

const MAX_SECONDS = 6;

// تأخير بين كل زوج (ملصق + صوت) باش ما نغرقوش الشات: افتراضي 3 ثواني،
// بين 1 و10، وكيتضبط بـ STICKER_AUDIO_DELAY.
const MIN_PAIR_DELAY = 1;
const MAX_PAIR_DELAY = 10;
const DEFAULT_PAIR_DELAY = 3;
const requestedDelay = Number(process.env.STICKER_AUDIO_DELAY);
const PAIR_DELAY = Number.isFinite(requestedDelay) && requestedDelay > 0
  ? Math.min(MAX_PAIR_DELAY, Math.max(MIN_PAIR_DELAY, requestedDelay))
  : DEFAULT_PAIR_DELAY;
const sleep = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

async function downloadBuffer(url) {
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 30000,
    maxContentLength: 50 * 1024 * 1024,
    headers: { 'user-agent': 'Mozilla/5.0' },
  });
  return Buffer.from(res.data);
}

async function searchVideos(query, want) {
  const urls = [];
  try {
    const res = await axios.get(`${global.API_BASE}/api/v1/search/tiktok`, {
      params: { text: query },
      timeout: 20000,
    });
    for (const v of res.data?.videos || []) {
      const url = v?.play || v?.url;
      if (url && !urls.includes(url)) urls.push(url);
      if (urls.length >= want) return urls;
    }
  } catch { /* المصدر الأول طايح */ }

  for (const url of await searchTiktok(query, want)) {
    if (!urls.includes(url)) urls.push(url);
    if (urls.length >= want) break;
  }
  return urls;
}

async function sendPair(m, conn, buffer) {
  // نقصّو الفيديو قبل التحويل: ملصق واتساب قصير وصغير، والفيديو الكامل
  // كيخلي التحويل يطول أو يفشل (وكذلك الصوت كيكون طويل بزاف).
  const clip = (await trimVideo(buffer, MAX_SECONDS)) || buffer;
  let sent = 0;

  try {
    const webp = await sticker(clip, null, 'KINISIYA SOUND', '𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓');
    if (Buffer.isBuffer(webp) && webp.length) {
      await conn.sendMessage(m.chat, { sticker: webp }, { quoted: m });
      sent++;
    }
  } catch (e) {
    console.error(`⚠️ ستيك-صوتي: فشل الملصق: ${e.message}`);
  }

  try {
    const voice = await toVoiceNote(clip);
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

  if (sent) await sleep(PAIR_DELAY);
  return sent;
}

const MIN_COUNT = 10;
const MAX_COUNT = 30;
const DEFAULT_COUNT = 10;

function parseQuery(raw) {
  const parts = (raw || '').trim().split(/\s+/).filter(Boolean);
  const last = parts[parts.length - 1] || '';
  if (parts.length > 1 && /^\d+$/.test(last)) {
    const n = Math.min(MAX_COUNT, Math.max(MIN_COUNT, parseInt(last, 10)));
    return { query: parts.slice(0, -1).join(' '), count: n };
  }
  return { query: parts.join(' '), count: DEFAULT_COUNT };
}

const handler = async (m, { conn, usedPrefix, command, text }) => {
  const { query, count } = parseQuery(text);
  const target = m.quoted ? m.quoted : m;
  const mimetype = target.mimetype || '';
  const isVideo = /video|gif/i.test(mimetype);

  if (!query && !isVideo) {
    return m.reply(
      `⚠️ كتب الاسم اللي بغيتي، أو رُد على فيديو.\n\n` +
      `مثال:\n*${usedPrefix + command} كراش*\n*${usedPrefix + command} ضحك*\n\n` +
      `📌 كنجيبو فيديوهات متحركة + الصوت ديالها فـ رسائل صوتية (أول ${MAX_SECONDS} ثواني).\n` +
      `🔢 زيد العدد من ${MIN_COUNT} ل ${MAX_COUNT}: *${usedPrefix + command} ضحك 20*`
    );
  }

  await m.react('⌛');

  // رابط تيك توك مباشرة: نحمّلو من tikwm بلا بحث.
  if (isTiktokUrl(query)) {
    try {
      const info = await fetchTiktok(query);
      const buffer = await downloadBuffer(info.video);
      const sent = await sendPair(m, conn, buffer);
      await m.react(sent ? '✅' : '❌');
      if (!sent) return m.reply('❌ فشل التحويل، جرّب فيديو أقصر.');
      return conn.reply(m.chat, `✅ *تم!*\n🎬 ملصق متحرك + 🔊 الصوت\n📌 ${info.title}`, m);
    } catch (e) {
      await m.react('❌');
      return m.reply(`❌ ما قدرتش نحمّل الرابط: ${e.message}`);
    }
  }

  // الرد على فيديو: واحد فقط.
  if (!query) {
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
    const sent = await sendPair(m, conn, buffer);
    await m.react(sent ? '✅' : '❌');
    if (!sent) return m.reply('❌ فشل التحويل، جرّب فيديو أقصر.');
    return conn.reply(m.chat, '✅ *تم!*\n🎬 ملصق متحرك + 🔊 الصوت فـ رسالة صوتية.', m);
  }

  await conn.reply(m.chat, `> 🔎 كنقلب على ${count} فيديو بصوت لـ *"${query}"*...`, m);

  let urls = [];
  try {
    urls = await searchVideos(query, count);
  } catch (e) {
    console.error(`⚠️ ستيك-صوتي: فشل البحث: ${e.message}`);
  }

  if (!urls.length) {
    await m.react('❌');
    return m.reply(
      `❌ ما لقيتش فيديوهات لـ *"${query}"*.\n\n` +
      `جرّب كلمة أخرى، ولا رُد على فيديو/جيف مباشرة بالأمر.`
    );
  }

  let done = 0;
  let cursor = 0;
  const worker = async () => {
    while (cursor < urls.length) {
      const url = urls[cursor++];
      try {
        const buffer = await downloadBuffer(url);
        if (!buffer?.length) continue;
        const sent = await sendPair(m, conn, buffer);
        if (sent) done++;
      } catch (e) {
        console.error(`⚠️ ستيك-صوتي: ${e.message}`);
      }
    }
  };
  // عامل واحد: بجوج كانو الملصقات والأصوات كيتلخبطو (صوت ديال فيديو مع
  // ملصق فيديو آخر).
  await worker();

  await m.react(done ? '✅' : '❌');
  if (!done) return m.reply('❌ فشل التحويل، جرّب كلمة أخرى أو فيديو أقصر.');

  await conn.reply(
    m.chat,
    `✅ *تم!*\n🎬 *${done}* ملصق متحرك + 🔊 نفس العدد فـ رسائل صوتية.\n` +
    `🔎 *البحث:* ${query}\n\n> واتساب ما كيسمحش بالصوت داخل الملصق نفسه، لهذا كنصيفطو معاه.`,
    m
  );
};

handler.help = ['ستيك-صوتي <اسم>', 'ستيك-صوتي (رد على فيديو)'];
handler.tags = ['sticker', 'tools'];
handler.command = /^(ستيك-صوتي|ستيكر-صوتي|ملصق-صوتي)$/i;

export default handler;
