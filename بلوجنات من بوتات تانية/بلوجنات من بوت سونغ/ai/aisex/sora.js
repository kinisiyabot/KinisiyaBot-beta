import { createCharacter } from '../../lib/character.js'

// Sora: see lib/personas.js for the persona and the opening scene.
const handler = createCharacter({ key: 'sora' })

handler.help = ['sora <message>', 'sora image', 'sora video', 'sora reset']
handler.tags = ['ai']
handler.command = /^(sora)$/i

export default handler
