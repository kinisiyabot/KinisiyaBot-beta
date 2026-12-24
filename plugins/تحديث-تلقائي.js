// تنبيه التحديث: كيشيك على آخر Release فـ GitHub، وإلا كان جديد كيبعت
// للمطور فـ الخاص رابط التحميل مباشرة. ما كيلمسش الكود بوحدو — التثبيت
// بيد المطور، حيت أغلب النسخ كتكون ZIP بلا git.
import { sendButtons, ctaUrl, quickReply } from '../lib/buttons.js';
import { readInteractiveReply } from '../lib/interactive.js';
import { matchesAny } from '../lib/identity.js';
import {
    DEFAULT_REPO,
    applyUpdate,
    githubToken,
    isGitRepo,
    isNewerRelease,
    latestRelease,
    localBuild,
    readState,
    writeState,
} from '../lib/auto-update.js';

const CHECK_MS = Number(process.env.UPDATE_CHECK_MS || 30 * 60 * 1000);
const BRANCH = process.env.UPDATE_BRANCH || 'main';
const RESTART_AFTER_UPDATE = process.env.UPDATE_RESTART === '1';

const sizeMb = (bytes) => (bytes ? `${(bytes / 1048576).toFixed(1)} MB` : '');

function ownerJids() {
    return (global.owner || [])
        .map((entry) => String(Array.isArray(entry) ? entry[0] : entry).replace(/\D/g, ''))
        .filter(Boolean)
        .map((num) => `${num}@s.whatsapp.net`);
}

const isOwner = (jid) => matchesAny(jid, global.owner || []);

export function releaseText(release, local) {
    const lines = [
        '🆕 *نسخة جديدة من Kinisiya جاهزة*',
        '',
        `🔖 الجديدة: \`${release.tag}\``,
    ];
    if (local?.tag || local?.sha) lines.push(`📦 عندك دابا: \`${local.tag || local.sha}\``);
    if (release.zipSize) lines.push(`💾 الحجم: ${sizeMb(release.zipSize)}`);
    // الرابط فـ النص حتى إلا ما بانوش الأزرار (fallback عادي).
    if (release.zipUrl) lines.push(`⬇️ ${release.zipUrl}`);
    else if (release.url) lines.push(`🔗 ${release.url}`);
    lines.push('', 'حمّلها، فكّها فوق المجلد القديم، وعاود شغّل `node index.js`.');
    return lines.join('\n');
}

async function notifyOwners(release, local) {
    const conn = global.conn;
    if (!conn?.user?.id) return false;

    let sent = false;
    for (const jid of ownerJids()) {
        const buttons = [];
        if (release.zipUrl) buttons.push(ctaUrl('⬇️ تحميل النسخة', release.zipUrl));
        buttons.push(quickReply('✅ تم', 'تحديث_تم'), quickReply('⏭ تخطي', 'تحديث_لا'));
        try {
            await sendButtons(conn, jid, {
                title: '🆕 تحديث جديد',
                text: releaseText(release, local),
                footer: 'KINISIYA BOT · تحديث',
                buttons,
            });
            sent = true;
        } catch (error) {
            console.warn('⚠️ ما قدرتش نرسل تنبيه التحديث:', error?.message || error);
        }
    }
    return sent;
}

async function check({ notify = true } = {}) {
    const state = readState();
    const repo = state.repo || DEFAULT_REPO;
    const release = await latestRelease({ repo, token: githubToken() });
    const local = localBuild();

    state.checkedAt = Date.now();
    state.latest = release.tag;
    writeState(state);

    if (!isNewerRelease(local, release)) return { release, local, notified: false, reason: 'up-to-date' };
    if (state.skipped === release.tag || state.notified === release.tag) {
        return { release, local, notified: false, reason: 'already-seen' };
    }
    if (!notify) return { release, local, notified: false, reason: 'new' };

    const notified = await notifyOwners(release, local);
    if (notified) {
        state.notified = release.tag;
        writeState(state);
    }
    return { release, local, notified, reason: notified ? 'notified' : 'offline' };
}

async function apply(m, conn) {
    if (!isGitRepo()) {
        const release = await latestRelease({ repo: readState().repo || DEFAULT_REPO, token: githubToken() });
        return m.reply(
            `ℹ️ النسخة ديالك ماشي git clone، فالتحديث كيتدار بيد.\n` +
                `🔖 الأحدث: \`${release.tag}\`\n` +
                (release.zipUrl ? `⬇️ ${release.zipUrl}` : release.url)
        );
    }

    const state = readState();
    await m.reply('⏳ كنحمّل التحديث... هادشي كياخد شي دقيقة.');
    try {
        const result = await applyUpdate({ branch: BRANCH });
        state.notified = state.latest || '';
        delete state.skipped;
        state.updatedAt = Date.now();
        writeState(state);

        await m.reply(
            `✅ *تم التحديث*\n\n` +
                `🔖 قبل: \`${result.oldSha.slice(0, 7)}\`\n` +
                `🔖 دابا: \`${result.newSha.slice(0, 7)}\`\n` +
                `📦 الحزم: ${result.depsChanged ? 'تعاودو تنصبو' : 'ما تبدلاتش'}` +
                (RESTART_AFTER_UPDATE ? '\n\n♻️ كنعاود نشعل البوت...' : '\n\nℹ️ باش يتطبق كولشي (خاصة `lib/`) عاود شعل البوت.')
        );

        if (RESTART_AFTER_UPDATE) setTimeout(() => process.exit(0), 2000);
    } catch (error) {
        console.warn('❌ فشل التحديث:', error.message);
        await m.reply(`❌ فشل التحديث: ${error.message}`);
    }
}

async function skip(m) {
    const state = readState();
    try {
        const release = await latestRelease({ repo: state.repo || DEFAULT_REPO, token: githubToken() });
        state.skipped = release.tag;
        writeState(state);
        await m.reply(`👍 مزيان، غادي نستنى النسخة الجاية.\n🔖 تسجل \`${release.tag}\``);
    } catch (error) {
        await m.reply(`❌ ما قدرتش نقرا GitHub: ${error.message}`);
    }
}

const handler = async (m, { conn, command }) => {
    if (!isOwner(m.sender)) return;

    const cmd = String(command || '').toLowerCase();
    if (cmd === 'تحديث_نعم') return apply(m, conn);
    if (cmd === 'تحديث_لا') return skip(m);
    if (cmd === 'تحديث_تم') return m.reply('👍 مزيان، حمّل النسخة وعاود شغّل البوت.');

    try {
        const { release, local, reason } = await check();
        if (reason === 'notified') return;
        const label =
            {
                'up-to-date': 'راك على آخر نسخة ✅',
                'already-seen': 'هاد النسخة تسجلت — كنستنى واحدة جديدة',
                offline: 'كاينة نسخة جديدة ولكن ما قدرتش نوصل ليك فـ الخاص',
                new: 'كاينة نسخة جديدة',
            }[reason] || reason;
        await m.reply(
            `${label}\n🔖 عندك: \`${local.tag || local.sha || 'غير معروف'}\`\n` +
                `🔖 الأحدث: \`${release.tag}\`` +
                (release.zipUrl ? `\n⬇️ ${release.zipUrl}` : '')
        );
    } catch (error) {
        await m.reply(`❌ ما قدرتش نشيك على GitHub: ${error.message}`);
    }
};

handler.before = async (m, { conn }) => {
    const id = readInteractiveReply(m.message)?.id;
    if (!['تحديث_نعم', 'تحديث_لا', 'تحديث_تم'].includes(id)) return false;
    if (!isOwner(m.sender)) return false;
    if (id === 'تحديث_نعم') await apply(m, conn);
    else if (id === 'تحديث_لا') await skip(m);
    else await m.reply('👍 مزيان، حمّل النسخة وعاود شغّل البوت.');
    return true;
};

handler.help = ['تحديث'];
handler.tags = ['owner'];
handler.command = /^(تحديث|تحديث_نعم|تحديث_لا|تحديث_تم)$/i;

if (!global.__autoUpdateTimer && process.env.AUTO_UPDATE !== 'off') {
    // أول شيك بعد 45 ثانية (من بعد ما يدخل البوت ويوجد الاتصال)، ومن بعد كل
    // 30 دقيقة. الأخطاء كتتسجل كتحذير فقط — ماشي console.error — باش
    // self-heal ما ياخدش البوت فـ حلقة إعادة تشغيل على سيرفر بلا إنترنت.
    setTimeout(() => check().catch((error) => console.warn('⚠️ فحص التحديث:', error.message)), 45000).unref?.();
    global.__autoUpdateTimer = setInterval(() => {
        check().catch((error) => console.warn('⚠️ فحص التحديث:', error.message));
    }, CHECK_MS);
    global.__autoUpdateTimer.unref?.();
}

export default handler;
