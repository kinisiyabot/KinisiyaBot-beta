// Shows "typing…" (or "recording…") while a command runs.
//
// The update is fire-and-forget: a slow socket must never delay the reply.
export function startPresence(conn, jid, { type = 'composing', refreshMs = 8000, maxMs = 180000 } = {}) {
  let stopped = false
  let refresh = null
  let limit = null

  const send = (state) => {
    try {
      const pending = conn?.sendPresenceUpdate?.(state, jid)
      if (pending && typeof pending.catch === 'function') pending.catch(() => {})
    } catch {
      // presence is cosmetic: never let it throw into the handler
    }
  }

  const stop = () => {
    if (stopped) return
    stopped = true
    if (refresh) clearInterval(refresh)
    if (limit) clearTimeout(limit)
    send('paused')
  }

  if (!conn?.sendPresenceUpdate || !jid) return stop

  send(type)
  refresh = setInterval(() => {
    if (!stopped) send(type)
  }, refreshMs)
  limit = setTimeout(stop, maxMs)
  return stop
}
