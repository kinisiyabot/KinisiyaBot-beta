// منطق مشترك لأوامر الإيديت (اغنيه / كوره / سيارات): بحث تيك توك + كروسل.
// كل بطاقة كتتحضّر بوحدها (Promise.allSettled): بطاقة فاشلة ما كتسقطش الباقي،
// والمستخدم ما كيشوفش خطأ إلى وصلات على الأقل بطاقة وحدة.
import fetch from 'node-fetch'
import * as pkg from '@whiskeysockets/baileys'

const { proto, generateWAMessageFromContent, generateWAMessageContent } = pkg

export const EDIT_PRESETS = {
  'اغنيه': { example: 'eminem', footer: '📹 تيك توك فيديو', query: (name) => `Best Edit lyrics for ${name}` },
  'كوره': { example: 'ميسي', footer: '🩸 تيك توك فيديو', query: (name) => `Best Edit for ${name}` },
  'سيارات': { example: 'bmw', footer: '🌹 تيك توك فيديو', query: (name) => `Best Edit car for ${name}` },
}

export async function searchTiktokEdits(query, { apiBase = global.API_BASE, timeout = 20000 } = {}) {
  const url = `${apiBase}/api/v1/search/tiktok?text=${encodeURIComponent(query)}`
  const res = await fetch(url, { signal: AbortSignal.timeout(timeout) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  return Array.isArray(data?.videos) ? data.videos.filter((video) => video?.play) : []
}

async function videoHeader(conn, url) {
  const { videoMessage } = await generateWAMessageContent({ video: { url } }, { upload: conn.waUploadToServer })
  return videoMessage
}

export async function buildEditCards(conn, videos, footer = '📹 تيك توك فيديو') {
  const settled = await Promise.allSettled(videos.map((video) => videoHeader(conn, video.play)))
  const cards = []
  settled.forEach((result, index) => {
    if (result.status !== 'fulfilled' || !result.value) return
    const video = videos[index]
    cards.push({
      body: proto.Message.InteractiveMessage.Body.fromObject({ text: '' }),
      footer: proto.Message.InteractiveMessage.Footer.fromObject({ text: footer }),
      header: proto.Message.InteractiveMessage.Header.fromObject({
        title: video.title || 'بدون عنوان',
        hasMediaAttachment: true,
        videoMessage: result.value,
      }),
      nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({ buttons: [] }),
    })
  })
  return cards
}

export function createEditHandler(presetName) {
  const preset = EDIT_PRESETS[presetName]

  return async (m, { conn, args, usedPrefix, command }) => {
    try {
      if (!args[0]) {
        return conn.reply(
          m.chat,
          `[❗️] استخدم الأمر هكذا:\n${usedPrefix}${command} <اسم الاغنيه>\nمثال: ${usedPrefix}${command} ${preset.example}`,
          m,
        )
      }

      const searchText = preset.query(args.join(' '))
      await conn.reply(m.chat, `🔎 البحث الجاهز:\n${searchText}`, m)
      await conn.reply(m.chat, '⏳ جاري البحث في تيك توك ...', m)

      let videos = []
      try {
        videos = await searchTiktokEdits(searchText)
      } catch (e) {
        console.error(`⚠️ [ايديت-${presetName}] فشل البحث: ${e.message}`)
      }

      if (!videos.length) {
        return conn.reply(m.chat, `❌ ما فيش نتائج ل "${searchText}"`, m)
      }

      const cards = await buildEditCards(conn, videos.slice(0, 3), preset.footer)
      if (!cards.length) {
        // ولا بطاقة ما تحضّرت: كنصيفطو الروابط بدل ما نسكتو.
        const links = videos.slice(0, 3).map((video, i) => `${i + 1}. ${video.title || 'بدون عنوان'}\n${video.play}`).join('\n\n')
        return conn.reply(m.chat, `⚠️ ما قدرتش نحمّل المعاينات، هذي الروابط مباشرة:\n\n${links}`, m)
      }

      const msg = generateWAMessageFromContent(
        m.chat,
        {
          viewOnceMessage: {
            message: {
              messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
              interactiveMessage: proto.Message.InteractiveMessage.fromObject({
                body: proto.Message.InteractiveMessage.Body.create({ text: `🎬 *نتائج البحث عن:* ${searchText}` }),
                footer: proto.Message.InteractiveMessage.Footer.create({ text: '🔎 بواسطة: Dark API' }),
                header: proto.Message.InteractiveMessage.Header.create({ hasMediaAttachment: false }),
                carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.fromObject({ cards }),
              }),
            },
          },
        },
        { quoted: m },
      )

      await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
    } catch (err) {
      console.error(err)
      conn.reply(m.chat, `❌ حصل خطأ أثناء البحث!\n\n${err}`, m)
    }
  }
}
