import { usage } from '../lib/kit.js'

const MAP = {
    love: '❤️', fire: '🔥', cool: '😎', happy: '😄', sad: '😢', angry: '😠', star: '⭐', money: '💰',
    food: '🍔', coffee: '☕', music: '🎵', phone: '📱', time: '⏰', home: '🏠', car: '🚗', book: '📚',
    sun: '☀️', moon: '🌙', rain: '🌧️', party: '🎉', king: '👑', heart: '💖', cat: '🐱', dog: '🐶',
}

const handler = async (m, { args, usedPrefix, command }) => {
    const input = args.join(' ').trim() || m.quoted?.text || ''
    if (!input) return usage(m, usedPrefix, command, '<text>')
    const out = input.replace(/\b[\w']+\b/g, (word) => (MAP[word.toLowerCase()] ? `${word} ${MAP[word.toLowerCase()]}` : word))
    await m.reply(out)
}

handler.help = ['emojify <text>']
handler.tags = ['text']
handler.command = /^(emojify)$/i

export default handler
