// Runs one plugin file in isolation and calls every command with empty text.
// Network, DNS and child processes are blocked so the run is safe and fast:
// plugins take their "missing input" or error path instead of hitting APIs.
import dns from "node:dns";
import cp from "node:child_process";

const file = process.argv[2];
const TIMEOUT_MS = Number(process.env.SMOKE_TIMEOUT || 5000);

process.on("unhandledRejection", () => {});
process.on("uncaughtException", () => {});

function blockedError() {
    const e = new Error("SMOKE_NETWORK_BLOCKED");
    e.code = "ENOTFOUND";
    return e;
}

// DNS is enough to stop every hostname-based call (axios, node-fetch, undici)
// without breaking TLS sockets the way a net.Socket patch would.
dns.lookup = (_host, options, cb) => {
    const done = typeof options === "function" ? options : cb;
    if (typeof done === "function") process.nextTick(() => done(blockedError()));
};
dns.promises.lookup = async () => {
    throw blockedError();
};
globalThis.fetch = async () => {
    throw blockedError();
};
cp.exec = (_cmd, options, cb) => {
    const done = typeof options === "function" ? options : cb;
    if (typeof done === "function") process.nextTick(() => done(new Error("SMOKE_EXEC_BLOCKED")));
    return { on() { return this; }, kill() {}, stdout: { on() {} }, stderr: { on() {} } };
};
cp.execSync = () => {
    throw new Error("SMOKE_EXEC_BLOCKED");
};
cp.spawn = () => ({ on() { return this; }, stdout: { on() {} }, stderr: { on() {} }, kill() {}, unref() {} });

await import("../config.js");
await import("../lib/globals.js");
// index.js loads this one before the rest because it defines shared globals.
if (!file.endsWith("_content.js")) {
    try { await import("../plugins/_content.js"); } catch {}
}
const { API_BASE } = await import("../lib/config.js");

global.API_BASE = API_BASE;
const jid0 = "212675036009@s.whatsapp.net";
global.opts = {};
global.prefix = /^[#!./-]/;
global.timestamp = { start: new Date() };
global.support = { ffmpeg: "ffmpeg", ffprobe: "ffprobe", ffmpegWebp: true, convert: false, magick: false, gm: false, find: false };
global.plugins = {};

global.db = {
    data: { users: {}, chats: {}, stats: { users: 0, chats: 0 }, settings: {}, msgs: {}, sticker: {} },
    write: async () => {},
    read: async () => {},
};
global.db.data.users[jid0] = { name: "Smoke", exp: 0, level: 0, money: 1000, limit: 10, warn: 0, registered: true, lang: "ar", commands: 0 };
global.db.data.chats[jid0] = { isBanned: false, welcome: true, detect: true, sWelcome: "", sBye: "", sPromote: "", sDemote: "", antiLink: false, antiToxic: false, antidelete: false, ai: true, miku: true };
global.loadDatabase = async () => {};
// handler.js defines this in production; plugins throw their user-facing
// messages with it, so the harness must provide it too.
global.dfail = () => {};

const noop = async () => ({});
const conn = new Proxy(
    {
        user: { id: "212675036009:33@s.whatsapp.net", jid: "212675036009@s.whatsapp.net", name: "smoke", lid: "172048387182781@lid" },
        ws: { readyState: 1 },
        ev: { on() {}, off() {}, emit() {} },
        authState: { creds: { me: { id: "212675036009:33@s.whatsapp.net" } }, keys: { set: noop, get: noop } },
    },
    {
        get(target, prop) {
            if (prop in target) return target[prop];
            if (typeof prop === "symbol") return undefined;
            return noop;
        },
    }
);

global.conn = conn;

const jid = "212675036009@s.whatsapp.net";
function makeMessage(text) {
    return {
        key: { id: "SMOKE" + Math.random().toString(36).slice(2), remoteJid: jid, fromMe: false },
        chat: jid,
        sender: jid,
        chatId: jid,
        fromMe: false,
        isGroup: false,
        isBaileys: true,
        text,
        body: text,
        message: { conversation: text },
        mtype: "conversation",
        msg: { conversation: text },
        mentionedJid: [],
        quoted: null,
        name: "Smoke",
        pushName: "Smoke",
        reply: async () => ({}),
        react: async () => ({}),
        download: async () => Buffer.alloc(0),
        error: null,
        exp: 0,
    };
}

const { loadPlugin } = await import("../lib/plugin-load.js");
const loaded = await loadPlugin(file);
if (!loaded.ok) {
    console.log(JSON.stringify({ file, loadError: String(loaded.error?.message || loaded.error) }));
    process.exit(0);
}

const { resolvePluginExports } = await import("../lib/plugin-loader.js");
const list = Object.values(resolvePluginExports(loaded.module, "plugin"));
const results = [];

for (const plugin of list) {
    const runFn = typeof plugin === "function" ? plugin : plugin?.run;
    if (typeof runFn !== "function") continue;
    const raw = plugin.command;
    const names = [];
    if (typeof raw === "string") names.push(raw);
    else if (Array.isArray(raw)) names.push(...raw.filter((c) => typeof c === "string"));
    else if (raw instanceof RegExp) names.push(raw.toString());

    for (const command of names.length ? [names[0]] : ["(no-command)"]) {
        const m = makeMessage("");
        const extra = {
            match: [],
            usedPrefix: ".",
            noPrefix: command,
            _args: [],
            args: [],
            command,
            text: "",
            conn,
            participants: [],
            groupMetadata: {},
            userGroup: {},
            botGroup: {},
            isROwner: false,
            isOwner: false,
            isRAdmin: false,
            isAdmin: false,
            isBotAdmin: false,
            isPrems: false,
            chatUpdate: {},
            __dirname: "",
            __filename: file,
            user: {},
            chat: {},
            settings: {},
        };
        const started = Date.now();
        let status = "ok";
        let error = null;
        let where = null;
        try {
            await Promise.race([
                Promise.resolve(runFn.call(conn, m, extra)),
                new Promise((_r, rej) => setTimeout(() => rej(new Error("SMOKE_TIMEOUT")), TIMEOUT_MS)),
            ]);
        } catch (e) {
            // `throw 'نص'` is this codebase's way of sending a message to the
            // user; only a real Error is a bug.
            if (typeof e === "string" || typeof e === "boolean" || typeof e === "number") {
                status = "msg";
                error = String(e).replace(/\s+/g, " ").slice(0, 80);
            } else if (e?.message === "SMOKE_TIMEOUT") {
                status = "timeout";
                error = "SMOKE_TIMEOUT";
            } else {
                status = "throw";
                error = String(e?.message || e).split("\n")[0].slice(0, 220);
                where = (e?.stack || "").split("\n").slice(1, 3).join(" | ").slice(0, 240);
            }
        }
        results.push({ command, status, error, where, ms: Date.now() - started, aliases: names.length });
    }
}

console.log(JSON.stringify({ file, results }));
process.exit(0);
