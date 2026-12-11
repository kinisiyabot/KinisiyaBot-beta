import { dirname } from "path";
import { fileURLToPath } from "url";
import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import fluent_ffmpeg from "fluent-ffmpeg";
import { fileTypeFromBuffer } from "file-type";
import webp from "node-webpmux";
import fetch from "node-fetch";
const __dirname = dirname(fileURLToPath(import.meta.url));

function sticker6(img, url) {
    return new Promise(async (resolve, reject) => {
        if (url) {
            const res = await fetch(url);
            if (res.status !== 200) throw await res.text();
            img = await res.buffer();
        }
        const type = (await fileTypeFromBuffer(img)) || {
            mime: "application/octet-stream",
            ext: "bin",
        };
        if (type.ext == "bin") reject(img);
        // مجلد tmp قد لا يكون موجوداً في تنصيب جديد، فتفشل الكتابة بـ ENOENT.
        const tmpDir = path.join(__dirname, "../tmp");
        await fs.promises.mkdir(tmpDir, { recursive: true });
        // اسم فريد: +new Date() وحدو كيتكرر فـ نفس الميلي ثانية، فجوج تحويلات
        // متوازيين كيتقاسمtik نفس الملف → unlink ENOENT وستيكر خاسر.
        const unique = `${Date.now()}-${process.pid}-${Math.random().toString(36).slice(2, 10)}`;
        const tmp = path.join(tmpDir, `${unique}.${type.ext}`);
        const out = path.join(tmp + ".webp");
        await fs.promises.writeFile(tmp, img);
        const Fffmpeg = /video/i.test(type.mime)
            ? fluent_ffmpeg(tmp).inputFormat(type.ext)
            : fluent_ffmpeg(tmp).input(tmp);
        Fffmpeg.on("error", function (err) {
            console.error(err);
            fs.promises.unlink(tmp).catch(() => {});
            reject(img);
        })
            .on("end", async function () {
                fs.promises.unlink(tmp).catch(() => {});
                let resultSticker = await fs.promises.readFile(out);
                
                if (resultSticker.length > 1000000) {
                    resultSticker = await sticker6_compress(img, null);
                }

                resolve(resultSticker);
            })
            .addOutputOptions([
                `-vcodec`,
                `libwebp`,
                `-vf`,
                `scale='min(320,iw)':min'(320,ih)':force_original_aspect_ratio=decrease,fps=15, pad=320:320:-1:-1:color=white@0.0, split [a][b]; [a] palettegen=reserve_transparent=on:transparency_color=ffffff [p]; [b][p] paletteuse`,
            ])
            .toFormat("webp")
            .save(out);
    });
}

function sticker6_compress(img, url) {
    return new Promise(async (resolve, reject) => {
        if (url) {
            const res = await fetch(url);
            if (res.status !== 200) throw await res.text();
            img = await res.buffer();
        }
        const type = (await fileTypeFromBuffer(img)) || {
            mime: "application/octet-stream",
            ext: "bin",
        };
        if (type.ext == "bin") reject(img);
        // مجلد tmp قد لا يكون موجوداً في تنصيب جديد، فتفشل الكتابة بـ ENOENT.
        const tmpDir = path.join(__dirname, "../tmp");
        await fs.promises.mkdir(tmpDir, { recursive: true });
        // اسم فريد: +new Date() وحدو كيتكرر فـ نفس الميلي ثانية، فجوج تحويلات
        // متوازيين كيتقاسمtik نفس الملف → unlink ENOENT وستيكر خاسر.
        const unique = `${Date.now()}-${process.pid}-${Math.random().toString(36).slice(2, 10)}`;
        const tmp = path.join(tmpDir, `${unique}.${type.ext}`);
        const out = path.join(tmp + ".webp");
        await fs.promises.writeFile(tmp, img);
        const Fffmpeg = /video/i.test(type.mime)
            ? fluent_ffmpeg(tmp).inputFormat(type.ext)
            : fluent_ffmpeg(tmp).input(tmp);
        Fffmpeg.on("error", function (err) {
            console.error(err);
            fs.promises.unlink(tmp).catch(() => {});
            reject(img);
        })
            .on("end", async function () {
                fs.promises.unlink(tmp).catch(() => {});
                resolve(await fs.promises.readFile(out));
            })
            .addOutputOptions([
                `-vcodec`,
                `libwebp`,
                `-vf`,
                `scale='min(224,iw)':min'(224,ih)':force_original_aspect_ratio=decrease,fps=15, pad=224:224:-1:-1:color=white@0.0, split [a][b]; [a] palettegen=reserve_transparent=on:transparency_color=ffffff [p]; [b][p] paletteuse`,
            ])
            .toFormat("webp")
            .save(out);
    });
}

async function addExif(
    webpSticker,
    packname,
    author,
    categories = [""],
    extra = {}
) {
    const img = new webp.Image();
    const stickerPackId = crypto.randomBytes(32).toString("hex");
    const json = {
        "sticker-pack-id": stickerPackId,
        "sticker-pack-name": packname,
        "sticker-pack-publisher": author,
        emojis: categories,
        ...extra,
    };
    const exifAttr = Buffer.from([
        0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
        0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
    ]);
    const jsonBuffer = Buffer.from(JSON.stringify(json), "utf8");
    const exif = Buffer.concat([exifAttr, jsonBuffer]);
    exif.writeUIntLE(jsonBuffer.length, 14, 4);
    await img.load(webpSticker);
    img.exif = exif;
    return await img.save(null);
}

async function sticker(img, url, ...args) {
    // ffmpeg is the only conversion path: the old wa-sticker-formatter fallback
    // needed a native `sharp` binary, which does not install on Termux/arm and
    // failed with "Cannot find module sharp-linux-x64.node".
    if (global.support && global.support.ffmpeg === false) {
        throw new Error(
            "⚠️ ffmpeg غير مثبّت، ولا يمكن صناعة الملصقات بدونه.\n" +
                "Termux: pkg install ffmpeg\nLinux: sudo apt install ffmpeg"
        );
    }
    let lastError = new Error("فشل تحويل الصورة إلى ملصق");
    try {
        const stiker = await sticker6(img, url);
        if (!Buffer.isBuffer(stiker)) throw new Error(String(stiker));
        if (stiker.includes("WEBP")) {
            try {
                return await addExif(stiker, ...args);
            } catch {
                return stiker;
            }
        }
    } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
    }
    throw lastError;
}

const support = {
    ffmpeg: true,
    ffprobe: true,
    ffmpegWebp: true,
    convert: true,
    magick: false,
    gm: false,
    find: false,
};

export { sticker, sticker6, addExif, support };