import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const HASH_FILE = join(HERE, 'hashes.json')

export class CoreIntegrityError extends Error {
  constructor(failures) {
    super(
      'KINISIYA CORE INTEGRITY FAILURE\n' +
        failures.map((f) => `- ${f}`).join('\n') +
        '\nThe bot will not start. Restore the protected core or run `npm run core:hash` if you changed it intentionally.',
    )
    this.name = 'CoreIntegrityError'
    this.failures = failures
  }
}

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex')
}

export function verifyCoreFiles({ dir = HERE, hashes } = {}) {
  let expected = hashes
  if (!expected) {
    if (!existsSync(HASH_FILE)) return { ok: false, failures: ['hashes.json: missing'] }
    try {
      expected = JSON.parse(readFileSync(HASH_FILE, 'utf8'))
    } catch {
      return { ok: false, failures: ['hashes.json: invalid JSON'] }
    }
  }

  const failures = []
  for (const [file, hash] of Object.entries(expected || {})) {
    const filePath = join(dir, file)
    if (!existsSync(filePath)) {
      failures.push(`${file}: missing`)
      continue
    }
    if (sha256(readFileSync(filePath)) !== hash) {
      failures.push(`${file}: modified`)
    }
  }
  return { ok: failures.length === 0, failures }
}

export function assertCoreIntegrity() {
  const result = verifyCoreFiles()
  if (!result.ok) throw new CoreIntegrityError(result.failures)
  return true
}

export { HERE as CORE_DIR, HASH_FILE as CORE_HASH_FILE }
