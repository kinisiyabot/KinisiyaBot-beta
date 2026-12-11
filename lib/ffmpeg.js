import { existsSync } from "node:fs";
import { delimiter, dirname } from "node:path";
import { spawnSync } from "node:child_process";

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
    const found = { ffmpeg: runs("ffmpeg"), ffprobe: runs("ffprobe") };

    if (!found.ffmpeg) {
        try {
            const { default: bin } = await import("ffmpeg-static");
            if (bin && existsSync(bin)) {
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
                prepend(dirname(bin));
                found.ffprobe = runs("ffprobe");
            }
        } catch {
            // نفس الحالة أعلاه.
        }
    }

    return found;
}
