import { sendButtons, quickReply } from '../lib/buttons.js';
import { readInteractiveReply } from '../lib/interactive.js';

const DEVELOPER = '212693863911@s.whatsapp.net';

const FEEDBACK = {
    1: '*❒═[تقييم بنجمة واحدة]═❒*\n\n*❒ أوووه يا حب، تقييم نجمة بس؟ قولنا إيه اللي مضايقك ونحسنه! 🙁*',
    2: '*❒═[تقييم بنجمتين]═❒*\n\n*❒ مش بطال بس نقدر نعمل أحسن من كده، قول لنا نغير إيه! 😅*',
    3: '*❒═[تقييم بثلاث نجوم]═❒*\n\n*❒ تقييم لطيف، مبسوط إنك معانا، بس عايزين نوصل للكمال يا حب 🌟*',
    4: '*❒═[تقييم بأربع نجوم]═❒*\n\n*❒ تقييم جامد يا نجم! بنوعدك دايمًا نبقى على مستوى توقعاتك 💪*',
    5: '*❒═[تقييم بخمس نجوم]═❒*\n\n*❒ الله عليك يا أسطورة! شكراً على دعمك، انت كده بتخلينا نطير من الفرحة! 🚀❤️*',
};

async function sendRatingMenu(m, conn) {
    return sendButtons(conn, m.chat, {
        title: 'تقييم البوت',
        text: 'مرحبا يا حب 👋 أتمنى أنك بخير ♥️\nالان يمكنك تقييم البوت لكي يتحسن اكثر',
        footer: 'خـلــيك صـــادق فــي تــقــيــمـك يا حب ❤️🥹',
        buttons: [1, 2, 3, 4, 5].map((n) => quickReply('⭐'.repeat(n), `rate_${n}`)),
    }, m);
}

async function submitRating(m, conn, stars) {
    const sender = String(m.sender || '').split('@')[0];

    try {
        await conn.sendMessage(
            DEVELOPER,
            {
                text: `*❒═[تم استلام تقييم للبوت]═❒*\n\n*❒ التقييم: [ ${stars} نجوم ]*\n*❒ بواسطة: [ +${sender} ]*\n\n*❒ نأمل أن نكون عند حسن ظنك.*`,
            },
            { quoted: m }
        );
    } catch (error) {
        console.error('❌ فشل إرسال التقييم للمطور:', error.message);
    }

    await m.reply(`${FEEDBACK[stars]}\n\n*رابط التواصل مع المطور:* wa.me/${DEVELOPER.split('@')[0]}`);
}

const handler = async (m, { conn, command }) => {
    const hit = /^rate_([1-5])$/i.exec(String(command || ''));
    if (hit) return submitRating(m, conn, Number(hit[1]));
    return sendRatingMenu(m, conn);
};

// الضغط على النجمة كيوصل كردّ تفاعلي (ممكن ملفوف بـ viewOnce)، ماشي كأمر نصي.
handler.before = async (m, { conn }) => {
    const reply = readInteractiveReply(m.message);
    const hit = /^rate_([1-5])$/i.exec(String(reply?.id || ''));
    if (!hit) return false;
    await submitRating(m, conn, Number(hit[1]));
    return true;
};

handler.help = ['تقييم'];
handler.tags = ['main'];
handler.command = /^(تقييم|تقيم|قيم|rate_[1-5])$/i;

export default handler;
