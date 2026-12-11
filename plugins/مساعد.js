// تواصل مع المطور من واتساب: أي رسالة فيها "كينيسيا بوت" كترد "موجود"
// وكتسجل الطلب باش يتصلح.
import { logIncoming, startOutbox } from '../lib/assistant-bridge.js';

const TRIGGER = /كينيسيا\s*بوت|kinisiya\s*bot/i;

export async function before(m, { conn, isROwner }) {
    startOutbox(conn);

    if (!isROwner) return;
    if (!m.text || m.fromMe) return;
    if (!TRIGGER.test(m.text)) return;

    logIncoming({ chat: m.chat, sender: m.sender, text: m.text });

    const ask = m.text.replace(TRIGGER, '').replace(/^[\s,.،:]+/, '').trim();
    await m.reply(
        `موجود 👋\n` +
        (ask ? `وصلني: _${ask}_\n` : '') +
        `كتب المشكل بالتفصيل وأنا نشوفو ونرد عليك هنا.`
    );
}

export default { before };
