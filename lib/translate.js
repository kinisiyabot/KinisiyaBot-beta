// Outgoing-message translation.
//
// The menu stores a language per chat. Every plugin writes Arabic strings, so
// the single place that can localise *all* of them is the send path: the text
// is translated here before Baileys sees it.
//
// Order of preference:
//   1. Arabic chat / unknown language  -> return as-is (no cost, no network).
//   2. Exact phrase in the built-in dictionary -> instant, offline.
//   3. Google Translate (cached) with a short timeout.
//   4. Anything that fails -> original text, so a message is never lost.
import { normalizeLang } from "./i18n.js";

const TOKEN_OPEN = "\uE000";
const TOKEN_CLOSE = "\uE001";
const CACHE_LIMIT = 500;
const DEFAULT_TIMEOUT = 3000;

const ARABIC = /[\u0600-\u06FF]/;

// Short strings that appear in most plugins; translating them locally keeps the
// common case instant and works with no network at all.
const PHRASES = {
    en: {
        "تم": "Done",
        "حسنا": "Okay",
        "جاري المعالجة": "Processing...",
        "انتظر قليلا": "Please wait...",
        "لم يتم العثور على نتائج": "No results found",
        "حدث خطأ": "An error occurred",
        "هذا الأمر للمجموعات فقط": "This command works in groups only",
        "هذا الأمر للمشرفين فقط": "This command is for admins only",
        "تم بنجاح": "Done successfully",
        "رابط المجموعة": "Group link",
    },
    es: {
        "تم": "Hecho",
        "حسنا": "Vale",
        "جاري المعالجة": "Procesando...",
        "انتظر قليلا": "Espera un momento...",
        "لم يتم العثور على نتائج": "No se encontraron resultados",
        "حدث خطأ": "Ocurrió un error",
        "هذا الأمر للمجموعات فقط": "Este comando solo funciona en grupos",
        "هذا الأمر للمشرفين فقط": "Este comando es solo para administradores",
        "تم بنجاح": "Hecho con éxito",
        "رابط المجموعة": "Enlace del grupo",
    },
};

const cache = new Map();
let translator = null;
let timeoutMs = DEFAULT_TIMEOUT;

// Tests inject a deterministic translator; production lazily loads Google.
export function setTranslator(fn, options = {}) {
    translator = fn;
    if (options.timeoutMs) timeoutMs = options.timeoutMs;
    cache.clear();
}

export function clearCache() {
    cache.clear();
}

async function defaultTranslator(text, to) {
    const mod = await import("@vitalets/google-translate-api");
    const translate = mod.translate || mod.default;
    const res = await translate(text, { to });
    return res?.text;
}

export function hasArabic(text) {
    return typeof text === "string" && ARABIC.test(text);
}

// URLs, @mentions and phone numbers must survive translation untouched.
export function maskText(text) {
    const values = [];
    const masked = text.replace(/(https?:\/\/\S+|@\d+|www\.\S+)/g, (match) => {
        values.push(match);
        return `${TOKEN_OPEN}${values.length - 1}${TOKEN_CLOSE}`;
    });
    return {
        masked,
        restore(value) {
            if (typeof value !== "string") return value;
            return value.replace(new RegExp(`${TOKEN_OPEN}(\\d+)${TOKEN_CLOSE}`, "g"), (m, i) => values[Number(i)] ?? m);
        },
    };
}

export function dictionaryLookup(text, lang) {
    const table = PHRASES[lang];
    if (!table) return null;
    return table[text.trim()] ?? null;
}

function remember(key, value) {
    if (cache.size >= CACHE_LIMIT) {
        const oldest = cache.keys().next().value;
        cache.delete(oldest);
    }
    cache.set(key, value);
}

export async function translateOutgoing(text, lang) {
    const target = normalizeLang(lang);
    if (!target || target === "ar") return text;
    if (typeof text !== "string" || text.trim().length < 2 || !hasArabic(text)) return text;
    if (process.env.TRANSLATE_OFF === "1") return text;

    const direct = dictionaryLookup(text, target);
    if (direct) return direct;

    const cacheKey = `${target}:${text}`;
    if (cache.has(cacheKey)) return cache.get(cacheKey);

    const { masked, restore } = maskText(text);
    try {
        const run = translator || defaultTranslator;
        const translated = await Promise.race([
            run(masked, target),
            new Promise((_, reject) => setTimeout(() => reject(new Error("translate timeout")), timeoutMs)),
        ]);
        const result = typeof translated === "string" && translated.trim() ? restore(translated) : text;
        remember(cacheKey, result);
        return result;
    } catch {
        return text;
    }
}

// Language chosen for this chat (group) or user (private). `null` means Arabic.
export function chatLanguage(jid) {
    const data = global.db?.data;
    if (!data || !jid) return null;
    return normalizeLang(data.chats?.[jid]?.lang) || normalizeLang(data.users?.[jid]?.lang) || null;
}

// Translates the text/caption of an outgoing content object in place-free form.
export async function localizeContent(jid, content) {
    if (!content || typeof content !== "object" || Buffer.isBuffer(content)) return content;
    const lang = chatLanguage(jid);
    if (!lang || lang === "ar") return content;
    const out = { ...content };
    if (typeof out.text === "string") out.text = await translateOutgoing(out.text, lang);
    if (typeof out.caption === "string") out.caption = await translateOutgoing(out.caption, lang);
    return out;
}
