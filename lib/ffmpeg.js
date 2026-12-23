import { accessSync, chmodSync, constants, existsSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { spawnSync } from "node:child_process";

// أرشيفات ZIP كتضيّع صلاحية التنفيذ، فـ ffmpeg/yt-dlp كيرجعو «Permission
// denied». كنصلحوها قبل أي تشغيل.
const unlock = (file) => {
    if (!file || !existsSync(file)) return file;
    try {
        accessSync(file, constants.X_OK);
        return file;
    } catch {
        try {
            chmodSync(file, 0o755);
        } catch {}
        return file;
    }
};

export function unlockBundledBinaries() {
    const root = process.cwd();
    unlock(join(root, "node_modules", "youtube-dl-exec", "bin", "yt-dlp"));
    try {
        unlock(join(root, "node_modules", "ffmpeg-static", "ffmpeg"));
        unlock(join(root, "node_modules", "ffprobe-static", process.platform === "win32" ? "bin/win32/x64/ffprobe.exe" : `bin/${process.platform}/${process.arch}/ffprobe`));
    } catch {}
}

const runs = (bin) => {
    try {
        return spawnSync(bin, ["-version"], { stdio: "ignore" }).status === 0;
    } catch {
        return false;
    }
};

const prepend = (dir) => {
    const path = process.env.PATH || "";
    if (!path.split(delimiter).includes(dir)) process.env.PATH = `${dir}${delimiter}${path}`;
};

/**
 * يضمن وجود `ffmpeg`/`ffprobe` في PATH.
 *
 * أغلب الاستضافات (و Termux) ما عندها ffmpeg، فتفشل الملصقات والصوت بلا سبب
 * واضح. الحزمتان `ffmpeg-static` و`ffprobe-static` اختياريتان: إن كانتا
 * مثبّتتين نضيف مجلديهما إلى PATH، وإن كان النظام فيه ffmpeg نتركه كما هو.
 */
export async function ensureFfmpegBinaries() {
    unlockBundledBinaries();
    const found = { ffmpeg: runs("ffmpeg"), ffprobe: runs("ffprobe") };

    if (!found.ffmpeg) {
        try {
            const { default: bin } = await import("ffmpeg-static");
            if (bin && existsSync(bin)) {
                unlock(bin);
                prepend(dirname(bin));
                found.ffmpeg = runs("ffmpeg");
            }
        } catch {
            // الحزمة غير مثبّتة أو فشل تنزيلها: يبقى ffmpeg غير متاح.
        }
    }

    if (!found.ffprobe) {
        try {
            const mod = await import("ffprobe-static");
            const bin = mod.default?.path || mod.path;
            if (bin && existsSync(bin)) {
                unlock(bin);
                prepend(dirname(bin));
                found.ffprobe = runs("ffprobe");
            }
        } catch {
            // نفس الحالة أعلاه.
        }
    }

    return found;
}
