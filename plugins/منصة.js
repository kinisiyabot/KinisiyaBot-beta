// معلومات المنصة اللي عليها البوت (رابط + حساب) — للمطور فقط وفـ الخاص.
import os from 'os';

const handler = async (m, { conn, isROwner }) => {
    if (!isROwner) return;
    if (m.isGroup) return m.reply('🔒 الأمر خاص — استعملو فـ الشات الخاص بوحدك.');

    const url = process.env.PANEL_URL || '';
    const user = process.env.PANEL_USER || '';
    const pass = process.env.PANEL_PASSWORD || '';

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
            `ما كنكتبهمش فـ الكود باش ما يتسربوش فـ GitHub.`
        );
    }
};

handler.help = ['منصة'];
handler.tags = ['owner'];
handler.command = /^(منصة|المنصة|panel)$/i;
handler.owner = true;

export default handler;
