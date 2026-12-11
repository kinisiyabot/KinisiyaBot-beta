import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { ensureFfmpegBinaries } from "../lib/ffmpeg.js";
import { toVoiceNote, sendVoiceNote } from "../lib/audio.js";

await ensureFfmpegBinaries();

const makeMp3 = () => {
    const dir = mkdtempSync(join(tmpdir(), "kinisiya-test-"));
    const file = join(dir, "tone.mp3");
    try {
        execFileSync("ffmpeg", ["-y", "-f", "lavfi", "-i", "sine=frequency=440:duration=0.4", "-c:a", "libmp3lame", file], {
            stdio: "ignore",
        });
        return { dir, mp3: execFileSync("cat", [file]) };
    } catch (error) {
        rmSync(dir, { recursive: true, force: true });
        throw error;
    }
};

const fakeConn = () => {
    const sent = [];
    return {
        sent,
        sendMessage: async (jid, content, options) => {
            sent.push({ jid, content, options });
            return { key: { id: "x" } };
        },
    };
};

test("toVoiceNote converts mp3 to ogg/opus", async () => {
    const { dir, mp3 } = makeMp3();
    try {
        const opus = await toVoiceNote(mp3);
        assert.ok(Buffer.isBuffer(opus));
        assert.equal(opus.subarray(0, 4).toString(), "OggS");
        assert.ok(opus.indexOf("OpusHead") > 0, "expected an Opus header");
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

test("sendVoiceNote sends ptt with the opus mimetype", async () => {
    const { dir, mp3 } = makeMp3();
    try {
        const conn = fakeConn();
        await sendVoiceNote(conn, "123@s.whatsapp.net", mp3, { quoted: { key: { id: "q" } } });
        assert.equal(conn.sent.length, 1);
        const { content } = conn.sent[0];
        assert.equal(content.ptt, true);
        assert.match(content.mimetype, /opus/);
        assert.equal(content.audio.subarray(0, 4).toString(), "OggS");
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

test("sendVoiceNote falls back to plain audio when conversion is impossible", async () => {
    const conn = fakeConn();
    await sendVoiceNote(conn, "123@s.whatsapp.net", Buffer.from("not audio"));
    assert.equal(conn.sent.length, 1);
    const { content } = conn.sent[0];
    assert.equal(content.ptt, false, "mp3 must never be sent as a voice note");
    assert.equal(content.mimetype, "audio/mpeg");
});

test("no plugin sends mp3 as a voice note", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const dir = new URL("../plugins/", import.meta.url);
    const offenders = [];
    for (const name of readdirSync(dir)) {
        if (!name.endsWith(".js")) continue;
        const source = readFileSync(new URL(name, dir), "utf8");
        if (/audio\/mpeg[^}]*ptt:\s*true/.test(source)) offenders.push(name);
    }
    assert.deepEqual(offenders, []);
});
