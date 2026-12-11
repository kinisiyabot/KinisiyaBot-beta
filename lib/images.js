import axios from "axios";

// Pinterest endpoint كيرجع 10 نتائج فقط فـ كل استعلام، وكل صيغة بحث كترجع
// صور مختلفة — لهذا كنبدّلو الكلمة باش نجمعو العدد المطلوب.
const VARIANTS = ["", "anime", "aesthetic", "wallpaper", "4k", "icon", "cute", "dark", "art", "edit", "pfp", "hd"];

export async function searchImages(query, want = 10) {
    const seen = new Set();
    const images = [];

    for (const variant of VARIANTS) {
        if (images.length >= want) break;
        const term = variant ? `${query} ${variant}` : query;
        try {
            const res = await axios.get(`${global.API_BASE}/api/v1/search/pinterest`, {
                params: { query: term },
                timeout: 10000,
            });
            for (const pin of res.data?.pins || []) {
                const url = pin?.image;
                if (!url || seen.has(url)) continue;
                seen.add(url);
                images.push(url);
                if (images.length >= want) break;
            }
        } catch {
            // جرّب الصيغة الموالية
        }
    }

    return images;
}
