import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const LOGGED_OUT_CODES = new Set([401, 403, 419])
export const RESTART_CODES = new Set([515, 428])
export const NETWORK_CODES = new Set([408, 500, 503, 504])

export class SessionLockedError extends Error {
  constructor(lockPath, pid) {
    super(
      `Session folder is already used by another process (pid ${pid}).\n` +
        `Stop the other bot before starting a new one. Lock: ${lockPath}`,
    )
    this.name = 'SessionLockedError'
    this.lockPath = lockPath
    this.pid = pid
  }
}

export function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    // EPERM means the process exists but belongs to another user.
    return error?.code === 'EPERM'
  }
}

export function readSessionLock(sessionDir) {
  const lockPath = join(sessionDir, '.kinisiya.lock')
  if (!existsSync(lockPath)) return null
  try {
    return { ...JSON.parse(readFileSync(lockPath, 'utf8')), lockPath }
  } catch {
    return { pid: null, lockPath, invalid: true }
  }
}

/**
 * Prevents two bot processes from using the same session folder. Two live
 * sockets on one linked device cause 440/401 loops and can get the device
 * removed by WhatsApp, so this is a hard startup guard.
 */
export function acquireSessionLock(sessionDir, { pid = process.pid } = {}) {
  mkdirSync(sessionDir, { recursive: true })
  const lockPath = join(sessionDir, '.kinisiya.lock')
  const existing = readSessionLock(sessionDir)
  if (existing && existing.pid && existing.pid !== pid && isProcessAlive(existing.pid)) {
    throw new SessionLockedError(lockPath, existing.pid)
  }

  writeFileSync(lockPath, JSON.stringify({ pid, startedAt: new Date().toISOString() }))
  let released = false
  const release = () => {
    if (released) return
    released = true
    try {
      const current = readSessionLock(sessionDir)
      if (!current || current.pid === pid) unlinkSync(lockPath)
    } catch {
      // A missing lock is already released.
    }
  }
  process.once('exit', release)
  return release
}

/**
 * Single source of truth for reconnect behavior.
 *
 * 401/403/419 are terminal: retrying a logged-out session only adds noise and
 * makes WhatsApp more likely to keep the device removed. 515/428 mean "restart
 * now with the same credentials" and must not be delayed. 440 means another
 * socket replaced us, so back off and let the other process win.
 */
export function disconnectPolicy(code, attempt = 0) {
  const n = Number(code) || 0
  if (LOGGED_OUT_CODES.has(n)) {
    return { action: 'stop', delay: 0, reason: 'logged-out', loggedOut: true }
  }
  if (RESTART_CODES.has(n)) {
    return { action: 'reconnect', delay: 0, reason: 'restart-required', loggedOut: false }
  }
  if (n === 440) {
    return { action: 'reconnect', delay: 5000, reason: 'connection-replaced', loggedOut: false }
  }
  if (n === 405) {
    return { action: 'refresh-version', delay: 3000, reason: 'version-mismatch', loggedOut: false }
  }
  const delay = Math.min(1000 * 2 ** Math.min(Math.max(attempt, 0), 5), 30000)
  return { action: 'reconnect', delay, reason: NETWORK_CODES.has(n) ? 'network' : 'unknown', loggedOut: false }
}

/**
 * Baileys sends the registration IQ immediately, before the Noise handshake
 * has finished. WhatsApp answers that with 401/405. The original fork fixed
 * this by waiting for `ws.open` + `validateConnection`; we reproduce the same
 * ordering without patching node_modules.
 */
export async function waitForHandshake(conn, { timeoutMs = 15000, settleMs = 1200 } = {}) {
  const ws = conn?.ws
  if (!ws) return false
  if (!ws.isOpen) {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        cleanup()
        reject(new Error('websocket did not open before pairing code request'))
      }, timeoutMs)
      const onOpen = () => {
        cleanup()
        resolve()
      }
      const cleanup = () => {
        clearTimeout(timer)
        ws.off?.('open', onOpen)
      }
      ws.once?.('open', onOpen)
    })
  }
  // validateConnection() sends the client payload after the socket opens.
  // A short settle keeps the registration IQ behind that payload.
  await new Promise((resolve) => setTimeout(resolve, settleMs))
  return true
}

export async function requestPairingCodeSafe(conn, phoneNumber, customPairingCode) {
  await waitForHandshake(conn)
  return conn.requestPairingCode(phoneNumber, customPairingCode)
}
