// Nudges a group that has been quiet for a long time.
//
// The watcher holds no timers of its own until start() is called, keeps one
// "last activity" per chat, and never nudges the same group twice inside the
// cooldown window. Sending errors are swallowed so one broken chat cannot stop
// the loop.
export function createIdleWatcher({
  getChats = () => [],
  sendMessage = () => {},
  sendPresence = () => {},
  thresholdMs = 3600000,
  cooldownMs = 21600000,
  intervalMs = 60000,
  groupsOnly = true,
  now = () => Date.now(),
} = {}) {
  const lastActivity = new Map()
  const lastNudge = new Map()
  let timer = null

  const touch = (chatId) => {
    if (chatId) lastActivity.set(String(chatId), now())
  }

  const tick = () => {
    const current = now()
    let chats = []
    try {
      chats = getChats() || []
    } catch {
      return 0
    }
    let sent = 0
    for (const raw of chats) {
      const chatId = String(raw)
      if (groupsOnly && !chatId.endsWith('@g.us')) continue
      const last = lastActivity.get(chatId)
      if (last == null || current - last < thresholdMs) continue
      const nudgedAt = lastNudge.get(chatId)
      if (nudgedAt != null && current - nudgedAt < cooldownMs) continue
      lastNudge.set(chatId, current)
      sent++
      try {
        sendPresence('recording', chatId)
      } catch {}
      Promise.resolve()
        .then(() => sendMessage(chatId, current - last))
        .catch(() => {})
    }
    return sent
  }

  return {
    touch,
    tick,
    start() {
      if (timer) return () => {}
      timer = setInterval(tick, intervalMs)
      return () => {
        clearInterval(timer)
        timer = null
      }
    },
    stats: () => ({ tracked: lastActivity.size, nudged: lastNudge.size }),
  }
}
