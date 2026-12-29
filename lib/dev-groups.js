// لستة جروبات البوت + إيجاد الجروب بالرقم أو الاسم (كونسول المطور)
const normalize = (value) =>
  String(value ?? '')
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .toLowerCase()

export async function listBotGroups(conn) {
  const all = (await conn.groupFetchAllParticipating()) || {}
  return Object.values(all)
    .map((group) => ({ jid: group.id, subject: group.subject || group.id }))
    .sort((a, b) => normalize(a.subject).localeCompare(normalize(b.subject)))
}

export function formatGroupList(groups, { max = 100 } = {}) {
  if (!groups.length) return '📋 ما لقيت أي جروب البوت فيه.'
  const shown = groups.slice(0, max)
  return [
    `*جروبات البوت (${groups.length})*`,
    ...shown.map((group, index) => `${index + 1}. ${group.subject}`),
    ...(groups.length > shown.length ? [`… و${groups.length - shown.length} جروب زيادة`] : []),
    '',
    'لإرسال أمر لجروب: .جروب <الرقم> <الأمر>',
    'مثال: .جروب 3 .تنصيب-تشغيل',
  ].join('\n')
}

export function resolveGroup(groups, target) {
  const value = String(target ?? '').trim()
  if (!value) return null

  if (/^\d+$/.test(value)) {
    const index = Number(value)
    return index >= 1 && index <= groups.length ? groups[index - 1] : null
  }

  const wanted = normalize(value.replace(/^["'«»]+|["'«»]+$/g, ''))
  if (!wanted) return null
  return (
    groups.find((group) => normalize(group.subject) === wanted) ||
    groups.find((group) => normalize(group.subject).includes(wanted)) ||
    groups.find((group) => group.jid === value) ||
    null
  )
}
