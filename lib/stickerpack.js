// إرسال حزمة ملصقات كباك واحد (stickerPackMessage) بدل 30 رسالة وحدة بوحدة.
// Baileys 6.7.24 ما عندوش دالة جاهزة، لهذا كنرفعو كل ملصق بـ
// prepareWAMessageMedia وكنبنيو StickerPackMessage بيدينا. إلى ما كانش
// الدعم فـ proto، كنرجعو لطريقة وحدة بوحدة بلا ما نطيّحو الأمر.
import * as pkg from '@whiskeysockets/baileys'

const { proto, prepareWAMessageMedia, generateWAMessageFromContent } = pkg

export function supportsStickerPack() {
  return Boolean(proto?.Message?.StickerPackMessage)
}

const STICKER_MIME = 'image/webp'

async function uploadSticker(conn, buffer, index) {
  const { stickerMessage } = await prepareWAMessageMedia(
    { sticker: buffer },
    { upload: conn.waUploadToServer },
  )
  if (!stickerMessage) throw new Error(`فشل رفع الملصق ${index + 1}`)
  return stickerMessage
}

export async function buildStickerPack(conn, { name, publisher, stickers, animated = false }) {
  if (!supportsStickerPack()) throw new Error('proto ما فيهش StickerPackMessage')

  const uploaded = await Promise.all(stickers.map((buffer, index) => uploadSticker(conn, buffer, index)))

  const packStickers = uploaded.map((sticker, index) => ({
    fileName: `${String(index + 1).padStart(3, '0')}.webp`,
    mimetype: STICKER_MIME,
    isAnimated: Boolean(sticker.isAnimated ?? animated),
    emojis: [],
    accessibilityLabel: '',
    isLottie: false,
    isAvatarSticker: false,
    // معلومات الوسائط اللي كيحتاجها العميل باش ينزّل الملصق
    mediaKey: sticker.mediaKey,
    directPath: sticker.directPath,
    fileSha256: sticker.fileSha256,
    fileEncSha256: sticker.fileEncSha256,
    fileLength: sticker.fileLength,
    mediaKeyTimestamp: sticker.mediaKeyTimestamp,
    url: sticker.url,
    height: sticker.height,
    width: sticker.width,
  }))

  const first = uploaded[0] || {}

  return proto.Message.StickerPackMessage.create({
    stickerPackId: `kinisiya-${Date.now()}`,
    name: name || 'KINISIYA PACK',
    publisher: publisher || '𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓',
    stickers: packStickers,
    fileLength: first.fileLength,
    fileSha256: first.fileSha256,
    fileEncSha256: first.fileEncSha256,
    mediaKey: first.mediaKey,
    directPath: first.directPath,
  })
}

export async function sendStickerPack(conn, jid, { name, publisher, stickers, quoted, animated } = {}) {
  if (!stickers?.length) return { mode: 'none', sent: 0 }

  try {
    const pack = await buildStickerPack(conn, { name, publisher, stickers, animated })
    const msg = generateWAMessageFromContent(jid, { stickerPackMessage: pack }, { userJid: conn.user?.id, quoted })
    await conn.relayMessage(jid, msg.message, { messageId: msg.key.id })
    return { mode: 'pack', sent: stickers.length }
  } catch (error) {
    console.error(`⚠️ حزمة: فشل إرسال الباك (${error.message}) — كنصيفطو وحدة بوحدة.`)
    let sent = 0
    for (const webp of stickers) {
      try {
        await conn.sendMessage(jid, { sticker: webp }, quoted ? { quoted } : undefined)
        sent++
      } catch (e) {
        console.error(`⚠️ حزمة: فشل ملصق: ${e.message}`)
      }
    }
    return { mode: 'individual', sent }
  }
}
