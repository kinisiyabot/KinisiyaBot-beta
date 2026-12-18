import assert from 'node:assert/strict'
import { test } from 'node:test'

// الألعاب النصية (فكك/كت/عاصمه/ايموجي/تاريخ/عين) كانت ما كتجاوبش إلا إلا ردّ
// المستخدم بـ quote على السؤال. دابا الجواب العادي فـ الشات كيتقبل، بشرط
// يكون قريب من الجواب الصحيح باش ما نزعقوش على كل رسالة.
const load = (f) => import(`../plugins/${f}?v=${Date.now()}`)

function makeConn(game, key, value) {
  const conn = { [key]: { 'c@g.us': [ { id: 'Q1' }, value, 500, setTimeout(() => {}, 0) ] }, replies: [] }
  conn.reply = async (jid, text) => { conn.replies.push(String(text)) }
  return conn
}

function makeM(text, extra = {}) {
  const replies = []
  const m = {
    chat: 'c@g.us',
    sender: '212693863911@s.whatsapp.net',
    text,
    fromMe: false,
    reply: async (t) => { replies.push(String(t)) },
    replies,
    ...extra,
  }
  return m
}

test('answer without quoting wins the tekateki game', async () => {
  const { default: handler } = await load('اجابه 2.js')
  const conn = makeConn('tekateki', 'tekateki', { response: 'باريس' })
  const m = makeM('باريس')
  await handler.before.call(conn, m)
  assert.match(m.replies.join('\n'), /صحيحه/)
  assert.equal(conn.tekateki['c@g.us'], undefined, 'game must be cleared after a correct answer')
})

test('a close guess without quoting says "اقتربت"', async () => {
  const { default: handler } = await load('اجابه 2.js')
  const conn = makeConn('tekateki', 'tekateki', { response: 'باريس' })
  const m = makeM('باريز')
  await handler.before.call(conn, m)
  assert.match(m.replies.join('\n'), /اقـتـربـت/)
})

test('unrelated chat while a game is active stays silent', async () => {
  const { default: handler } = await load('اجابه 2.js')
  const conn = makeConn('tekateki', 'tekateki', { response: 'باريس' })
  const m = makeM('السلام عليكم')
  await handler.before.call(conn, m)
  assert.equal(m.replies.length, 0)
})

test('commands are never treated as answers', async () => {
  const { default: handler } = await load('اجابه 2.js')
  const conn = makeConn('tekateki', 'tekateki', { response: 'باريس' })
  const m = makeM('.باريس')
  await handler.before.call(conn, m)
  assert.equal(m.replies.length, 0)
})

test('answer without quoting wins the tebakbendera game', async () => {
  const { before } = await load('اجابه.js')
  const conn = makeConn('tebakbendera', 'tebakbendera', { name: 'Morocco' })
  const m = makeM('morocco')
  await before.call(conn, m)
  assert.match(conn.replies.join('\n'), /مبروك الايجابه صح/)
})

test('surrender works without quoting', async () => {
  const { before } = await load('اجابه.js')
  const conn = makeConn('tebakbendera', 'tebakbendera', { name: 'Morocco' })
  const m = makeM('انسحب')
  await before.call(conn, m)
  assert.match(conn.replies.join('\n'), /كنت ممكن تكسب/)
})
