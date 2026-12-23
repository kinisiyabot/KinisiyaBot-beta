import { resolveTarget } from '../lib/identity.js'

let handler = async (m, { conn, text, usedPrefix, isAdmin, isOwner, command, participants }) => {
  if (!isAdmin && !isOwner) 
    return conn.reply(m.chat, '*╮──────────────────⟢ـ*\n*❐↞┇✦ هذا الأمر مخصص للمشرفين فقط ↞*\n*╯──────────────────⟢ـ*', m);

  let user;

  if (m.mentionedJid && m.mentionedJid.length > 0) {
    user = resolveTarget(participants, [m.mentionedJid[0]]); // منشن
  } else if (m.quoted) {
    user = resolveTarget(participants, [m.quoted.sender]); // رد
  } else if (text) {
    let number = text.replace(/[^0-9]/g, '');
    if (number.length < 11 || number.length > 13) {
      return conn.reply(m.chat, '*╮──────────────────⟢ـ*\n*❐↞┇✦ الرقم غير صحيح، الرجاء إدخال رقم صالح ↞*\n*╯──────────────────⟢ـ*', m);
    }
    user = resolveTarget(participants, [number + '@s.whatsapp.net']);
  } else {
    return conn.reply(m.chat, `*╮──────────────────⟢ـ*\n*❐↞┇✦ الرجاء منشن الشخص أولاً ↞*\n*❯ مثال:*\n> ${usedPrefix}ترقيه @منشن\n> ${usedPrefix}اعفاء @منشن\n*╯──────────────────⟢ـ*`, m);
  }

  try {
    if (command.match(/^(ترقيه|ترقية|ارفع|promote)$/i)) {
      await conn.groupParticipantsUpdate(m.chat, [user], 'promote');
      await conn.sendMessage(m.chat, {
        text: `*╮──────────────────⟢ـ*\n*❐↞┇✅ تم ترقية *@${user.split('@')[0]}* إلى مشرف ↞*\n*❐↞┇✦  𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓ꨄ︎ఌ دائماً بالخدمة ↞*\n*╯──────────────────⟢ـ*`,
        mentions: [user]
      }, { quoted: m });
    } else if (command.match(/^(demote|اعفاء|إعفاء|انزل|تنزيل)$/i)) {
      await conn.groupParticipantsUpdate(m.chat, [user], 'demote');
      await conn.sendMessage(m.chat, {
        text: `*╮──────────────────⟢ـ*\n*❐↞┇✅ تم إعفاء *@${user.split('@')[0]}* من الإدارة ↞*\n*❐↞┇✦  ◡̈⃝𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓ఌ دائماً بالخدمة ↞*\n*╯──────────────────⟢ـ*`,
        mentions: [user]
      }, { quoted: m });
    }
  } catch (e) {
    console.error(e);
    conn.reply(m.chat, '*╮──────────────────⟢ـ*\n*❐↞┇⚠️ حدث خطأ أثناء تنفيذ العملية ↞*\n*╯──────────────────⟢ـ*', m);
  }
};

handler.help = ['ترقيه @منشن', 'اعفاء @منشن'];
handler.tags = ['group'];
handler.command = ['ترقيه','ترقية','ارفع','promote','demote','اعفاء','إعفاء','انزل']; 
handler.group = true;
handler.admin = true;
handler.botAdmin = true;

export default handler;