// Globals that plugins expect to exist before any of them is imported.
// They used to be defined inside one plugin, which made every other plugin
// depend on that plugin's load order.
global.loading = async (m, conn, isDone = false) => {
    const text = isDone ? "✅" : "🔄";
    try {
        await conn.sendMessage(m.chat, { react: { text, key: m.key } });
    } catch {}
};

global.config = global.config || {
    author: "172048387182781",
    watermark: "©2026 𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓 𝐕1",
};

// Connected sub-bots. index.js appends to this list; plugins that broadcast to
// every bot read it, so it must never be undefined.
global.conns = global.conns || [];
