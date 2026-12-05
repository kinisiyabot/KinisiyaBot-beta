// سياسة تنفيذ الأوامر:
// - المجموعات: الأوامر تعمل كالعادة (مع صلاحيات كل بلوجن).
// - الخاص: أوامر المطور فقط. باقي الرسائل تذهب إلى الدردشة/الذكاء الاصطناعي.
// هذا يمنع أي شخص من تنفيذ أوامر البوت من الخاص، ويُبقي الخاص للدردشة.

export function commandPolicy({ isGroup, isOwner, isROwner } = {}) {
  if (isGroup) return { allow: true, reason: 'group' }
  if (isROwner || isOwner) return { allow: true, reason: 'developer' }
  return { allow: false, reason: 'private-owner-only' }
}

export function privateCommandNotice() {
  return '🔒 الأوامر في الخاص للمطور فقط. فعّل الذكاء الاصطناعي للدردشة، أو استعمل الأوامر في المجموعة المفعلة.'
}
