#!/usr/bin/env node
// رقعة صغيرة (idempotent) على Baileys 6.7.24 باش `sendMessage(jid, { stickerPack })`
// يخدم: كنزيدو فرع صغير فـ generateWAMessageContent اللي كيخلّي
// stickerPackMessage يوصل لـ relayMessage بلا تعديل فـ socket.
//
//   node scripts/patch-baileys.mjs
//
// إلى ما لقيناش الملف ولا الشكل تبدّل، كيخرج بـ 0 مع رسالة واضحة —
// lib/stickerpack.js عندو fallback (إرسال وحدة بوحدة) فالبوت ما كيتوقفش.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const MARKER = '/* openhands:stickerPack */'
const PINNED = '6.7.24'
const require = createRequire(import.meta.url)

function baileysDir() {
  for (const id of ['@whiskeysockets/baileys/package.json', '@whiskeysockets/baileys']) {
    try {
      const resolved = require.resolve(id)
      return id.endsWith('package.json') ? path.dirname(resolved) : path.dirname(resolved)
    } catch {}
  }
  return null
}

const dir = baileysDir()
if (!dir) {
  console.log('ℹ️ Baileys غير مثبّت — تخطّي الرقعة.')
  process.exit(0)
}

let version = 'unknown'
try {
  version = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version
} catch {}
if (version !== PINNED) {
  console.log(`⚠️ Baileys ${version} (المثبّت ${PINNED}). الرقعة مكتوبة لـ ${PINNED}.`)
}

const target = path.join(dir, 'lib', 'Utils', 'messages.js')
if (!fs.existsSync(target)) {
  console.log(`ℹ️ ما لقيتش ${path.relative(process.cwd(), target)} — تخطّي.`)
  process.exit(0)
}

const source = fs.readFileSync(target, 'utf8')
if (source.includes(MARKER)) {
  console.log('✅ الرقعة مطبّقة من قبل.')
  process.exit(0)
}

// Baileys 6.7.24: `export const generateWAMessageContent = async (message, options) => {`
// النسخ الأقدم كانت بـ `(m, options)`. كناخدو اسم البراميتر من المطابقة.
const ANCHOR = /(export )?const generateWAMessageContent = async \((\w+), options\) => \{\n/
const match = source.match(ANCHOR)
if (!match) {
  console.log('ℹ️ شكل messages.js تبدّل — ما لمست والو. الباك غادي يخدم بالطريقة الاحتياطية.')
  process.exit(0)
}

const arg = match[2]
const injection = `${match[0]}    ${MARKER}\n    if (${arg}?.stickerPack) {\n        return { stickerPackMessage: ${arg}.stickerPack }\n    }\n`
const patched = source.replace(ANCHOR, injection)

if (!fs.existsSync(`${target}.orig`)) fs.copyFileSync(target, `${target}.orig`)
fs.writeFileSync(target, patched)
console.log(`✅ تطبّقت الرقعة على ${path.relative(process.cwd(), target)} (Baileys ${version}).`)
