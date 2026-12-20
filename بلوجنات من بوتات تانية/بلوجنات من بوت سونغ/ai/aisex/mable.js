import { createCharacter } from '../../lib/character.js'

// Mabel: see lib/personas.js for the persona and the opening scene.
const handler = createCharacter({ key: 'mable' })

handler.help = ['mable <message>', 'mable image', 'mable video', 'mable reset']
handler.tags = ['ai']
handler.command = /^(mable)$/i

export default handler
