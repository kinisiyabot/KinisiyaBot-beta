// أصوات الشخصيات عبر Edge TTS (كل شخصية بصوت مختلف ينطق العربية مزيان).
import { speak, voiceNames, voiceFor } from '../lib/tts.js';
import { sendVoiceNote } from '../lib/audio.js';

const FEMALE = ['ياسمين', 'ندا', 'ليانا', 'ميرال', 'تاليا', 'رِنا', 'سيرين', 'فاي', 'نوفا', 'آية', 'لينا', 'رودينا', 'جودي', 'سلمى', 'ناريس', 'سندس'];

const handler = async (m, { conn, text, command, usedPrefix }) => {
  const name = command.trim();
  const isVoice = voiceNames().includes(name);

  if (!isVoice || !text) {
    const femaleList = FEMALE.filter(v => voiceNames().includes(v)).map(v => `🎙️ *${v}*`).join('\n');
    const maleList = voiceNames().filter(v => !FEMALE.includes(v)).map(v => `🎙️ *${v}*`).join('\n');

    return m.reply(
      `🗣️ *أصوات 𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓:*\n\n` +
      `👩 *نساء:*\n${femaleList}\n\n` +
      `👨 *رجال:*\n${maleList}\n\n` +
      `📘 *مثال:* ${usedPrefix}ياسمين مرحبا بيك\n` +
      `> كل شخصية بصوتها الحقيقي (نطق عربي صحيح).`
    );
  }

  try {
    await m.react('🎙️');
    const audio = await speak(text, name);
    await sendVoiceNote(conn, m.chat, audio, { quoted: m });
    await m.react('✅');
  } catch (e) {
    console.error(`⚠️ TTS ${name}: ${e.message}`);
    await m.react('❌');
    await m.reply(`❌ فشل توليد الصوت: ${e.message}`);
  }
};

handler.help = voiceNames().map(v => `${v} <نص>`);
handler.tags = ['voice-ai'];
handler.command = voiceNames();

export default handler;
