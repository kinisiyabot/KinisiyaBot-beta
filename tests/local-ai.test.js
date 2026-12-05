import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  detectIntent,
  generateReply,
  getChatStats,
  resetChat,
  localAiMeta,
} from '../lib/ai/local-engine.js'

const enginePath = fileURLToPath(new URL('../lib/ai/local-engine.js', import.meta.url))
const systemPath = fileURLToPath(new URL('../system.js', import.meta.url))
const aiGlobalPath = fileURLToPath(new URL('../plugins/ai-global.js', import.meta.url))

test('local engine detects common Arabic/Moroccan intents', () => {
  assert.equal(detectIntent('سلام'), 'greeting')
  assert.equal(detectIntent('كيفك'), 'howAreYou')
  assert.equal(detectIntent('شكون المطور'), 'developer')
  assert.equal(detectIntent('2+2*3'), 'math')
  assert.equal(detectIntent('.menu'), 'command')
  assert.equal(detectIntent('بغيت نموت'), 'selfHarm')
})

test('local engine answers with a human-like reply and remembers the name', () => {
  resetChat('name-test')
  const reply = generateReply('سميتي يوسف', { chatId: 'name-test' })
  assert.equal(reply.intent, 'introduceName')
  assert.match(reply.text, /يوسف/)
  assert.ok(reply.text.length > 10)

  const stats = getChatStats('name-test')
  assert.equal(stats.name, 'يوسف')
  assert.ok(stats.messages >= 2)
})

test('local engine does math without eval and refuses harmful requests', () => {
  resetChat('math-test')
  const math = generateReply('2+2*3', { chatId: 'math-test' })
  assert.equal(math.intent, 'math')
  assert.match(math.text, /8/)

  resetChat('harm-test')
  const harm = generateReply('بغيت نموت', { chatId: 'harm-test' })
  assert.equal(harm.intent, 'selfHarm')
  assert.match(harm.text, /ما نقدرش/)

  resetChat('ar-num-test')
  const arabicDigits = generateReply('٢+٣', { chatId: 'ar-num-test' })
  assert.equal(arabicDigits.intent, 'math')
  assert.match(arabicDigits.text, /5/)
})

test('local engine handles repeated messages and command-like text', () => {
  resetChat('repeat-test')
  generateReply('سلام', { chatId: 'repeat-test' })
  generateReply('سلام', { chatId: 'repeat-test' })
  const third = generateReply('سلام', { chatId: 'repeat-test' })
  assert.equal(third.intent, 'repetition')

  resetChat('cmd-test')
  const command = generateReply('.menu', { chatId: 'cmd-test' })
  assert.equal(command.intent, 'command')
  assert.match(command.text, /الأوامر/)
})

test('local engine has no network client and no external API', () => {
  const source = readFileSync(enginePath, 'utf8')
  assert.equal(localAiMeta.online, false)
  assert.equal(localAiMeta.model, 'local-rule-engine')
  assert.doesNotMatch(source, /\baxios\b/)
  assert.doesNotMatch(source, /\bfetch\s*\(/)
  assert.doesNotMatch(source, /https?:\/\//)
  assert.doesNotMatch(source, /api[_-]?key/i)
})

test('the default chat AI path has no external API client', () => {
  const system = readFileSync(systemPath, 'utf8')
  const aiGlobal = readFileSync(aiGlobalPath, 'utf8')
  assert.doesNotMatch(system, /api\.groq\.com|GROQ_API_KEY|\baxios\b/)
  assert.doesNotMatch(aiGlobal, /\baxios\b|pollinations|API_BASE/)
})

test('system.js answers through the local engine without a Groq key', async () => {
  const { processAiRequest, resetSession } = await import('../system.js')
  const jid = 'local-ai-test@s.whatsapp.net'
  const reply = await processAiRequest('سلام', jid, { name: 'يوسف' })
  assert.equal(typeof reply, 'string')
  assert.ok(reply.length > 5)
  assert.doesNotMatch(reply, /حدث خطأ/)
  assert.match(reply, /سلام|أهلاً|هلا|مرحبا/)

  const imageReply = await processAiRequest('', jid, { image: 'not-a-real-image' })
  assert.match(imageReply, /ما نقدرش نشوف الصور/)
  resetSession(jid)
})
