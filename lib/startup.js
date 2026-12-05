import { startupGreeting } from './core/persona.js'

export function ownerNumbers(list) {
  const out = []
  for (const item of Array.isArray(list) ? list : [list]) {
    const value = Array.isArray(item) ? item[0] : item
    const number = String(value ?? '').replace(/\D/g, '')
    if (number) out.push(number)
  }
  return [...new Set(out)]
}

/**
 * Sends the human-like startup line to the owner once the socket is open.
 * It never sends to the bot's own number and never blocks login on failure.
 */
export async function announceStartup(conn, greeting) {
  if (!conn?.user?.id) return
  if (process.env.STARTUP_GREETING === '0') return
  const me = String(conn.user.id).split('@')[0].split(':')[0]
  const text = greeting || startupGreeting({ name: conn.user.name })
  for (const number of ownerNumbers(global.owner)) {
    if (number === me) continue
    try {
      await conn.sendMessage(`${number}@s.whatsapp.net`, { text })
    } catch {
      // A failed greeting must never affect the connection.
    }
  }
}
