// لودر لبلوجنات ديال بوتات أخرى: كيقرا مجلد (بما فيه المجلدات الفرعية) وكيدير
// import لكل ملف .js، وكيدمجو فـ global.plugins بنفس شكل البلوجنات ديالنا.
// الأسماء كتاخد prefix (مثلاً `songs:ai/gpt.js`) باش ما تتخانقش مع plugins/.
import { readdirSync } from 'fs';
import { join, relative, sep } from 'path';
import { pathToFileURL } from 'url';
import { resolvePluginExports } from './plugin-loader.js';

const DEFAULT_TIMEOUT = 8000;

export function listPluginFiles(dir) {
    const out = [];
    const walk = (current) => {
        for (const entry of readdirSync(current, { withFileTypes: true })) {
            if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
            const full = join(current, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (entry.isFile() && entry.name.endsWith('.js')) out.push(full);
        }
    };
    walk(dir);
    return out.sort();
}

const commandSources = (plugins) => {
    const set = new Set();
    for (const plugin of Object.values(plugins || {})) {
        const cmd = plugin?.command;
        if (cmd instanceof RegExp) set.add(cmd.source);
        else if (typeof cmd === 'string') set.add(cmd);
        else if (Array.isArray(cmd)) cmd.forEach((c) => set.add(String(c)));
    }
    return set;
};

export async function loadExternalPlugins(dirs, { prefix = 'ext', timeoutMs = DEFAULT_TIMEOUT, plugins = global.plugins } = {}) {
    const report = { loaded: [], failed: [], duplicates: [] };
    const taken = commandSources(plugins);

    for (const dir of dirs) {
        let files;
        try {
            files = listPluginFiles(dir);
        } catch (error) {
            report.failed.push([dir, error.message]);
            continue;
        }

        for (const file of files) {
            const name = `${prefix}:${relative(dir, file).split(sep).join('/')}`;
            let timer;
            try {
                const mod = await Promise.race([
                    import(`${pathToFileURL(file).href}?v=${Date.now()}`),
                    new Promise((_, reject) => {
                        timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
                        timer.unref?.();
                    }),
                ]);
                const resolved = resolvePluginExports(mod, name);
                const usable = Object.entries(resolved).filter(
                    ([, v]) => v && (typeof v === 'function' || v.run || v.all || v.before || v.after)
                );

                if (!usable.length) {
                    report.failed.push([name, 'no handler']);
                    continue;
                }

                // نفس الأمر مسجل من قبل = البلوجن القديم كيبقى، الجديد كيتخطى.
                const clashes = usable.filter(([, v]) => v.command instanceof RegExp && taken.has(v.command.source));
                if (clashes.length === usable.length) {
                    report.duplicates.push(name);
                    continue;
                }

                for (const [key, value] of usable) {
                    plugins[key] = value;
                    if (value.command instanceof RegExp) taken.add(value.command.source);
                }
                report.loaded.push(name);
            } catch (error) {
                report.failed.push([name, String(error?.message || error).slice(0, 160)]);
            } finally {
                if (timer) clearTimeout(timer);
            }
        }
    }
    return report;
}
