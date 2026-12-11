import test from "node:test";
import assert from "node:assert/strict";

import {
    translateOutgoing,
    setTranslator,
    clearCache,
    hasArabic,
    maskText,
    dictionaryLookup,
    chatLanguage,
    localizeContent,
} from "../lib/translate.js";

test("Arabic chat returns the text untouched", async () => {
    assert.equal(await translateOutgoing("مرحبا بكم", "ar"), "مرحبا بكم");
    assert.equal(await translateOutgoing("مرحبا بكم", null), "مرحبا بكم");
});

test("non-Arabic text is not sent to the translator", async () => {
    let called = false;
    setTranslator(async () => {
        called = true;
        return "x";
    });
    assert.equal(await translateOutgoing("hello world", "en"), "hello world");
    assert.equal(called, false);
});

test("known phrases come from the offline dictionary", async () => {
    let called = false;
    setTranslator(async () => {
        called = true;
        return "x";
    });
    assert.equal(await translateOutgoing("تم", "en"), "Done");
    assert.equal(await translateOutgoing("تم", "es"), "Hecho");
    assert.equal(called, false);
    assert.equal(dictionaryLookup("غير موجود", "en"), null);
});

test("URLs and mentions survive translation", async () => {
    setTranslator(async (text) => text.replace("مرحبا", "Hello"));
    const out = await translateOutgoing("مرحبا https://example.com/a?b=1 @212612345678", "en");
    assert.equal(out, "Hello https://example.com/a?b=1 @212612345678");
});

test("maskText restores every placeholder", () => {
    const { masked, restore } = maskText("شوف https://a.b/c و @123456");
    assert.ok(!masked.includes("https://a.b/c"));
    assert.equal(restore(masked), "شوف https://a.b/c و @123456");
});

test("translator failures fall back to the original text", async () => {
    setTranslator(async () => {
        throw new Error("network down");
    });
    assert.equal(await translateOutgoing("رسالة تجريبية", "en"), "رسالة تجريبية");
});

test("results are cached per language", async () => {
    clearCache();
    let calls = 0;
    setTranslator(async (text) => {
        calls++;
        return `EN:${text}`;
    });
    const first = await translateOutgoing("نص جديد للاختبار", "en");
    const second = await translateOutgoing("نص جديد للاختبار", "en");
    assert.equal(first, second);
    assert.equal(calls, 1);
});

test("chatLanguage prefers the chat setting then the user setting", () => {
    global.db = { data: { chats: { "g@g.us": { lang: "en" } }, users: { "u@s.whatsapp.net": { lang: "es" } } } };
    assert.equal(chatLanguage("g@g.us"), "en");
    assert.equal(chatLanguage("u@s.whatsapp.net"), "es");
    assert.equal(chatLanguage("other@g.us"), null);
});

test("localizeContent translates text and caption only", async () => {
    global.db = { data: { chats: { "g@g.us": { lang: "en" } }, users: {} } };
    setTranslator(async (text) => text.replace("مرحبا", "Hello"));
    const out = await localizeContent("g@g.us", { text: "مرحبا", caption: "مرحبا", footer: "مرحبا" });
    assert.equal(out.text, "Hello");
    assert.equal(out.caption, "Hello");
    assert.equal(out.footer, "مرحبا");
});

test("hasArabic detects Arabic script", () => {
    assert.equal(hasArabic("مرحبا"), true);
    assert.equal(hasArabic("hello"), false);
    assert.equal(hasArabic(42), false);
});
