// استخراج معرّف فيديو يوتيوب من أي شكل رابط:
// watch?v=ID، youtu.be/ID، shorts/ID — مع تجاهل ?si= والبارامترات الأخرى.
const YOUTUBE_ID = /(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/

export function youtubeVideoId(input) {
  const match = String(input ?? '').match(YOUTUBE_ID)
  return match ? match[1] : null
}

export function canonicalYoutubeUrl(id) {
  return id ? `https://youtu.be/${id}` : null
}
