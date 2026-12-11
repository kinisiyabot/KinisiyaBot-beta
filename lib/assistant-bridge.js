import fs from 'fs';
import path from 'path';

// جسر بسيط بين واتساب وجلسة المساعد:
// - صندوق وارد: كل رسالة للمطور فيها "كينيسيا بوت" كتتسجل هنا.
// - صندوق صادر: المساعد كيكتب رد هنا، والبوت كيصيفطو.
const DIR = path.join(process.cwd(), 'session');
const INBOX = path.join(DIR, 'assistant-inbox.jsonl');
const OUTBOX = path.join(DIR, 'assistant-outbox.jsonl');

function ensureDir() {
    try { fs.mkdirSync(DIR, { recursive: true }); } catch { /* موجودة */ }
}

export function logIncoming({ chat, sender, text }) {
    ensureDir();
    const line = JSON.stringify({ at: new Date().toISOString(), chat, sender, text });
    try { fs.appendFileSync(INBOX, line + '\n'); } catch (e) { console.error('assistant inbox:', e.message); }
}

export function readInbox() {
    try {
        return fs.readFileSync(INBOX, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
    } catch { return []; }
}

export function queueReply(to, text) {
    ensureDir();
    try { fs.appendFileSync(OUTBOX, JSON.stringify({ to, text }) + '\n'); } catch (e) { console.error('assistant outbox:', e.message); }
}

// كيبدا مرة وحدة فقط؛ كيقرا الصندوق الصادر كل 5 ثواني وكيصيفط.
export function startOutbox(conn) {
    if (global.__assistantOutboxStarted) return;
    global.__assistantOutboxStarted = true;

    setInterval(async () => {
        let lines = [];
        try {
            lines = fs.readFileSync(OUTBOX, 'utf8').split('\n').filter(Boolean);
            if (!lines.length) return;
            fs.writeFileSync(OUTBOX, '');
        } catch { return; }

        for (const line of lines) {
            try {
                const { to, text } = JSON.parse(line);
                if (!to || !text) continue;
                await conn.sendMessage(to, { text });
            } catch (e) {
                console.error('assistant outbox send:', e.message);
            }
        }
    }, 5000);
}
