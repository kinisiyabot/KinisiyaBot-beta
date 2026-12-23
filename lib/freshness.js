// Drops the backlog WhatsApp replays when the bot comes back online.
//
// A message that was written while the bot was off (an hour, a day) is not
// answered: only messages newer than IGNORE_OLD_MESSAGES_MS are processed, and
// on a fresh connection anything older than a small grace window is treated as
// backlog even if it is still inside that limit.
export const DEFAULT_MAX_AGE_MS = Number(process.env.IGNORE_OLD_MESSAGES_MS ?? 120000)
export const DEFAULT_GRACE_MS = 5000

const secondsOf = (stamp) => {
  if (stamp === undefined || stamp === null) return 0
  if (typeof stamp === 'number') return stamp
  if (typeof stamp.toNumber === 'function') return stamp.toNumber()
  if (typeof stamp.low === 'number') return stamp.low
  const parsed = Number(stamp)
  return Number.isFinite(parsed) ? parsed : 0
}

export function messageAgeMs(m, now = Date.now()) {
  const seconds = secondsOf(m?.messageTimestamp)
  if (!Number.isFinite(seconds) || seconds <= 0) return 0
  return Math.max(0, now - seconds * 1000)
}

export function isStale(
  m,
  { maxAgeMs = DEFAULT_MAX_AGE_MS, graceMs = DEFAULT_GRACE_MS, connectedAt = globalThis.__connectionOpenedAt, now = Date.now() } = {}
) {
  if (!maxAgeMs || maxAgeMs <= 0) return false
  const age = messageAgeMs(m, now)
  if (age > maxAgeMs) return true
  if (connectedAt && now - connectedAt < maxAgeMs && age > graceMs) return true
  return false
}
