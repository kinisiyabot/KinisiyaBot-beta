import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const coreDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'lib', 'core')
const files = ['identity.js', 'persona.js']
const hashes = Object.fromEntries(
  files.map((file) => [file, createHash('sha256').update(readFileSync(join(coreDir, file))).digest('hex')]),
)
writeFileSync(join(coreDir, 'hashes.json'), `${JSON.stringify(hashes, null, 2)}\n`)
console.log('core hashes updated:')
for (const [file, hash] of Object.entries(hashes)) console.log(`  ${file}  ${hash}`)
