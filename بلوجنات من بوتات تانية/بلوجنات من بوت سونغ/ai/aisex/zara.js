import { createCharacter } from '../../lib/character.js'

// Zara: see lib/personas.js for the persona and the opening scene.
const handler = createCharacter({ key: 'zara' })

handler.help = ['zara <message>', 'zara image', 'zara video', 'zara reset']
handler.tags = ['ai']
handler.command = /^(zara)$/i

export default handler
