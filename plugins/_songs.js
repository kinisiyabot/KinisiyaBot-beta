// لودر بلوجنات بوت سونغ: كيقرا المجلد ديالو (بما فيه المجلدات الفرعية زي
// ai/ و ai/aisex/) وكيدمج البلوجنات فـ global.plugins، بلا ما ننقلوهم لـ
// plugins/ وبلا ما نبدلو اللودر الأساسي. الأسماء كتاخد prefix `songs:`.
import { existsSync } from 'fs';
import { join } from 'path';
import { loadExternalPlugins } from '../lib/external-plugins.js';

export const SONGS_DIR =
    process.env.SONGS_DIR || join(process.cwd(), 'بلوجنات من بوتات تانية', 'بلوجنات من بوت سونغ');

export async function loadSongs() {
    const dirs = [SONGS_DIR, ...String(process.env.EXTRA_PLUGIN_DIRS || '').split(':')].filter(
        (dir) => dir && existsSync(dir)
    );
    if (!dirs.length) return { loaded: [], failed: [], duplicates: [] };

    const report = await loadExternalPlugins(dirs, { prefix: 'songs' });
    const summary = `🎵 Songs: ${report.loaded.length} loaded, ${report.failed.length} skipped, ${report.duplicates.length} duplicate`;
    console.log(summary);
    for (const [name, why] of report.failed) console.log(`   ↳ ${name}: ${why}`);
    return report;
}

const handler = async () => {};

handler.help = [];
handler.tags = ['owner'];
handler.command = false;

// من بعد ما يكمل البوت التحميل، باش البلوجنات ديالنا يكونو مسجلين ونقدرو
// نتحققو من تعارض الأوامر.
setTimeout(() => {
    loadSongs().catch((error) => console.error('❌ Songs loader:', error.message));
}, 3000).unref?.();

export default handler;
