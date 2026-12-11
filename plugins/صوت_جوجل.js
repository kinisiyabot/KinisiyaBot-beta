import axios from 'axios';
import { sendVoiceNote } from '../lib/audio.js';

let handler = async (m, { args, conn }) => {
    if (!args[0]) return m.reply("❌ يرجى إدخال النص المُراد تحويله إلى صوت.\n\n*مثال:* .tts مرحباً بك");

    const text = args.join(" ");
    
    if (text.length > 200) {
        return m.reply("⚠️ النص طويل جداً، يرجى كتابة نص أقصر من 200 حرف.");
    }

    const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=ar&client=tw-ob`;

    try {
        const res = await axios.get(url, {
            responseType: "arraybuffer",
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36",
                "Referer": "https://translate.google.com/",
            },
        });

        await sendVoiceNote(conn, m.chat, Buffer.from(res.data), { quoted: m });
    } catch (err) {
        console.error("TTS Error:", err);
        m.reply("❌ حدث خطأ أثناء تحويل النص لصوت.");
    }
};

handler.help = ["tts <النص>"];
handler.tags = ["tools"];
handler.command = ["tts", "صوت", "جوجل"];

export default handler;
