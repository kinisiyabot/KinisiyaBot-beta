// تحديث تلقائي من GitHub: كيشيك على آخر كوميت فـ main، وكيبيعث للمالك
// زرّين (نعم/لا). "نعم" كيجيب الكود الجديد (git fetch + reset) وكيحدّث
// الحزم إلا تبدلات، "لا" كيتسجل الـsha باش ما يتسولش عليه مرة أخرى.
import { sendButtons, quickReply } from '../lib/buttons.js';
import { readInteractiveReply } from '../lib/interactive.js';
import { matchesAny } from '../lib/identity.js';
import {
    DEFAULT_REPO,
    applyUpdate,
    currentSha,
    githubToken,
    latestCommit,
    readState,
    shouldPrompt,
    writeState,
} from '../lib/auto-update.js';

const CHECK_MS = Number(process.env.UPDATE_CHECK_MS || 10 * 60 * 1000);
const BRANCH = process.env.UPDATE_BRANCH || 'main';
const RESTART_AFTER_UPDATE = process.env.UPDATE_RESTART === '1';

function ownerJids() {
    return (global.owner || [])
        .map((entry) => String(Array.isArray(entry) ? entry[0] : entry).replace(/\D/g, ''))
        .filter(Boolean)
        .map((num) => `${num}@s.whatsapp.net`);
}

const isOwner = (jid) => matchesAny(jid, global.owner || []);

async function promptOwners(commit) {
    const conn = global.conn;
    if (!conn?.user?.id) return false;

    for (const jid of ownerJids()) {
        await sendButtons(conn, jid, {
            title: '🆕 تحديث جديد',
            text:
                `*نزل تحديث جديد فـ GitHub* 🚀\n\n` +
                `📌 ${commit.message || 'بلا عنوان'}\n` +
                `🔖 \`${commit.short}\`\n` +
                (commit.url ? `🔗 ${commit.url}\n` : '') +
                `\nبغيتي نسوي التحديث دابا؟`,
            footer: 'KINISIYA BOT · auto-update',
            buttons: [quickReply('✅ نعم', 'تحديث_نعم'), quickReply('❌ لا', 'تحديث_لا')],
        });
    }
    return true;
}

async function check() {
    const state = readState();
    const repo = state.repo || DEFAULT_REPO;
    const commit = await latestCommit({ repo, token: githubToken() });

    state.checkedAt = Date.now();
    if (!state.applied) {
        state.applied = await currentSha();
        writeState(state);
        return { commit, prompted: false, reason: 'initialized' };
    }
    writeState(state);

    if (!shouldPrompt(state, commit)) {
        return { commit, prompted: false, reason: commit.sha === state.applied ? 'up-to-date' : 'skipped' };
    }

    const prompted = await promptOwners(commit);
    return { commit, prompted, reason: prompted ? 'prompted' : 'offline' };
}

async function apply(m, conn) {
    const state = readState();
    await m.reply('⏳ كنحمّل التحديث... هادشي كياخد شي دقيقة.');
    try {
        const result = await applyUpdate({ branch: BRANCH });
        state.applied = result.newSha;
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
        console.error('❌ فشل التحديث:', error.message);
        await m.reply(`❌ فشل التحديث: ${error.message}`);
    }
}

async function skip(m) {
    const state = readState();
    try {
        const commit = await latestCommit({ repo: state.repo || DEFAULT_REPO, token: githubToken() });
        state.skipped = commit.sha;
        writeState(state);
        await m.reply(`👍 مزيان، غادي نستنى التحديث الجاي.\n🔖 تسجل \`${commit.short}\``);
    } catch (error) {
        await m.reply(`❌ ما قدرتش نقرا GitHub: ${error.message}`);
    }
}

const handler = async (m, { conn, command }) => {
    if (!isOwner(m.sender)) return;

    const cmd = String(command || '').toLowerCase();
    if (cmd === 'تحديث_نعم') return apply(m, conn);
    if (cmd === 'تحديث_لا') return skip(m);

    try {
        const { commit, prompted, reason } = await check();
        if (prompted) return;
        const label = { 'up-to-date': 'راك على آخر نسخة ✅', skipped: 'هاد التحديث تسجل «لا» — كنستنى واحد جديد', initialized: 'تسجلت النسخة الحالية' }[reason] || reason;
        await m.reply(`${label}\n🔖 \`${commit.short}\` · ${commit.message}`);
    } catch (error) {
        await m.reply(`❌ ما قدرتش نشيك على GitHub: ${error.message}`);
    }
};

handler.before = async (m, { conn }) => {
    const id = readInteractiveReply(m.message)?.id;
    if (id !== 'تحديث_نعم' && id !== 'تحديث_لا') return false;
    if (!isOwner(m.sender)) return false;
    if (id === 'تحديث_نعم') await apply(m, conn);
    else await skip(m);
    return true;
};

handler.help = ['تحديث'];
handler.tags = ['owner'];
handler.command = /^(تحديث|تحديث_نعم|تحديث_لا)$/i;

if (!global.__autoUpdateTimer && process.env.AUTO_UPDATE !== 'off') {
    // أول شيك بعد 30 ثانية: كيسجل الـsha الحالي بلا ما يسول، باش ما يطلبش
    // تحديث للنسخة اللي خدامة دابا.
    setTimeout(() => check().catch((error) => console.error('❌ auto-update check:', error.message)), 30000).unref?.();
    global.__autoUpdateTimer = setInterval(() => {
        check().catch((error) => console.error('❌ auto-update check:', error.message));
    }, CHECK_MS);
    global.__autoUpdateTimer.unref?.();
}

export default handler;
