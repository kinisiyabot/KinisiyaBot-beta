// معلومات المنصة اللي عليها البوت (رابط + حساب) — للمطور فقط وفـ الخاص.
import os from 'os';
import fs from 'fs';
import path from 'path';

// القيم كتجي من البيئة، وإلا من session/panel.json (خارج git).
function readConfig() {
    let file = {};
    try {
        file = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'session', 'panel.json'), 'utf8'));
    } catch { /* ما كاينش */ }
    return {
        url: process.env.PANEL_URL || file.url || '',
        user: process.env.PANEL_USER || file.user || '',
        pass: process.env.PANEL_PASSWORD || file.password || '',
    };
}

const handler = async (m, { conn, isROwner }) => {
    if (!isROwner) return;
    if (m.isGroup) return m.reply('🔒 الأمر خاص — استعملو فـ الشات الخاص بوحدك.');

    const { url, user, pass } = readConfig();

    const uptimeH = (os.uptime() / 3600).toFixed(1);
    const info = [
        `🖥️ *معلومات المنصة*`,
        ``,
        `🔗 *الرابط:* ${url || '❌ ما مسجلش (حط PANEL_URL)'}`,
        `👤 *المستخدم:* ${user || '❌ ما مسجلش (حط PANEL_USER)'}`,
        `🔑 *كلمة السر:* ${pass || '❌ ما مسجلش (حط PANEL_PASSWORD)'}`,
        ``,
        `🌐 *الهوست:* ${os.hostname()}`,
        `⏱️ *مدة التشغيل:* ${uptimeH} ساعة`,
        `⚙️ *Node:* ${process.version}`,
        `> 𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓`,
    ].join('\n');

    await m.reply(info);
    if (!url || !pass) {
        await m.reply(
            `ℹ️ باش يبانو الرابط وكلمة السر، زيدهم فـ متغيرات البيئة ديال الاستضافة:\n\n` +
            `PANEL_URL=https://...\nPANEL_USER=...\nPANEL_PASSWORD=...\n\n` +
            `أو حطهم فـ ملف *session/panel.json* (خارج git):\n` +
            `{"url":"https://...","user":"...","password":"..."}\n\n` +
            `ما كنكتبهمش فـ الكود باش ما يتسربوش فـ GitHub.`
        );
    }
};

handler.help = ['منصة'];
handler.tags = ['owner'];
handler.command = /^(منصة|المنصة|panel)$/i;
handler.owner = true;

export default handler;
