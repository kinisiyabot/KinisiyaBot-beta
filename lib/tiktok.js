import fetch from "node-fetch";

const TIKWM = "https://www.tikwm.com/api/";
const HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    Accept: "application/json, text/javascript, */*; q=0.01",
    Referer: "https://www.tikwm.com/",
};

export const isTiktokUrl = (text = "") =>
    /^https?:\/\/(?:www\.|vm\.|vt\.|m\.)?tiktok\.com\/\S+/i.test(String(text).trim());

const absolute = (url) => (!url ? null : /^https?:\/\//i.test(url) ? url : `https://www.tikwm.com${url}`);

/**
 * يجيب بيانات فيديو تيك توك من tikwm (بدون علامة مائية).
 * الخدمة القديمة (`/api/feed/search` مع form-data) كانت ترجع فشل دائماً؛
 * النقطة الصحيحة هي `GET /api/?url=...`.
 */
export async function fetchTiktok(url) {
    const res = await fetch(`${TIKWM}?url=${encodeURIComponent(url)}&hd=1`, {
        headers: HEADERS,
        signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`tikwm HTTP ${res.status}`);

    const body = await res.json();
    if (!body || body.code !== 0 || !body.data) throw new Error(body?.msg || "tikwm returned no data");

    const d = body.data;
    return {
        title: d.title || "فيديو تيك توك",
        video: absolute(d.hdplay || d.play || d.wmplay),
        audio: absolute(d.music_info?.play || d.music),
        cover: absolute(d.cover || d.origin_cover),
        duration: Number(d.duration) || 0,
        author: {
            name: d.author?.nickname || "",
            id: d.author?.unique_id || "",
        },
    };
}

/**
 * بحث بالاسم عبر tikwm. Cloudflare كيبلوكي هاد المسار من بزاف ديال IPs،
 * لهذا كنرجعو [] بدل ما نطيحو، والـcaller كيدير fallback.
 */
export async function searchTiktok(keywords, count = 10) {
    try {
        const res = await fetch(
            `https://www.tikwm.com/api/feed/search?keywords=${encodeURIComponent(keywords)}&count=${count}&cursor=0&web=1`,
            { headers: HEADERS, signal: AbortSignal.timeout(20000) }
        );
        if (!res.ok) return [];
        const body = await res.json();
        const items = body?.data?.videos || [];
        return items
            .map((v) => absolute(v.play || v.hdplay || v.wmplay))
            .filter(Boolean);
    } catch {
        return [];
    }
}

export function tiktokCaption(info) {
    const lines = ["🩸 *تيك توك*", ""];
    if (info.title) lines.push(`📌 *العنوان:* ${info.title}`);
    if (info.author?.name) lines.push(`👤 *المنشئ:* ${info.author.name}${info.author.id ? ` (@${info.author.id})` : ""}`);
    if (info.duration) lines.push(`⏱ *المدة:* ${info.duration} ثانية`);
    return lines.join("\n");
}
