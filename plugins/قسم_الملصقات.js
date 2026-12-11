import fs from 'fs';
import axios from 'axios';

// قسم الملصقات: ما كانش مسجّل، فكان مخفي من القائمة رغم وجود الأوامر.
const COMMANDS = [
    ['ستيك <كلمة>', 'ملصقات من البحث (حتى 60)'],
    ['حزمة <كلمة>', '30 ملصق مرة وحدة'],
    ['ستيك-صوتي', 'رد على فيديو: ملصق متحرك + الصوت'],
    ['لملصق / s', 'رد على صورة/فيديو: يحوّلها لملصق'],
    ['ملصق', 'رد على ملصق: يعيد إرساله'],
    ['ملصقات <كلمة>', 'صور بينترست جاهزة للملصقات'],
];

let handler = async (m, { conn }) => {
    const mentionJid = m.sender || m.key.participant || m.key.remoteJid;
    const mentionId = mentionJid.split('@')[0];
    const taguser = `@${mentionId}`;

    const list = COMMANDS.map(([cmd, desc]) => `┊🎨┊:•⪼ ⌟${cmd}⌜ — ${desc}`).join('\n');

    const message = `*_:•⪼ مـــرحبــــاً بـــكـ/ﻲ يـا ❪${taguser}❫ في قسم الملصقات*
*⊏─๋︩︪─๋︩︪─๋︩︪─═͜⊐❪🎨❫⊏═─๋︩︪─๋︩︪─๋︩︪─⊐*
> *شرح القسم:•⪼ كل أوامر الملصقات هنا — بحث، حزم، ملصق متحرك بالصوت، وتحويل الصور.*
*❍━━━══━━❪🎨❫━━══━━━❍*
${list}
*❆━━━━━⊱⎔⌟🎨⌜⎔⊱━━━━━❆*
*┊🍷┊البوت:•⪼𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓*

> ملاحظة: ملصق واتساب ما كيقبلش الصوت، لهذا «ستيك-صوتي» كيصيفط الملصق المتحرك + الصوت فرسالة صوتية منفصلة.`;

    let imageUrl = null;
    let thumbnailBuffer = null;
    try {
        if (fs.existsSync('./media-links.txt')) {
            const links = fs.readFileSync('./media-links.txt', 'utf-8').split('\n').map(l => l.trim()).filter(Boolean);
            if (links.length) {
                imageUrl = links[Math.floor(Math.random() * links.length)];
                const resp = await axios.get(imageUrl, { responseType: 'arraybuffer', timeout: 15000 });
                thumbnailBuffer = Buffer.from(resp.data);
            }
        }
    } catch { imageUrl = null; }

    try {
        await conn.sendMessage(m.chat, { react: { text: '🎨', key: m.key } });
        if (imageUrl) {
            await conn.sendMessage(m.chat, {
                image: { url: imageUrl },
                caption: message,
                mentions: [mentionJid],
                contextInfo: {
                    mentionedJid: [mentionJid],
                    externalAdReply: {
                        title: ' ◡̈⃝𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓ఌ',
                        body: taguser,
                        thumbnail: thumbnailBuffer,
                        mediaType: 1,
                        sourceUrl: 'https://whatsapp.com/channel/0029Vb80wch30LKFioKenc2V',
                        renderLargerThumbnail: false,
                    },
                },
            }, { quoted: m });
        } else {
            await conn.sendMessage(m.chat, { text: message, mentions: [mentionJid] }, { quoted: m });
        }
    } catch (e) {
        console.error('قسم الملصقات:', e.message);
        await conn.sendMessage(m.chat, { text: message, mentions: [mentionJid] }, { quoted: m }).catch(() => {});
    }
};

handler.command = /^(قسم_sticker)$/i;
handler.exp = 50;

export default handler;
