import { createCharacter } from '../../lib/character.js'

// Yuki: see lib/personas.js for the persona and the opening scene.
const handler = createCharacter({ key: 'yuki' })

handler.help = ['yuki <message>', 'yuki image', 'yuki video', 'yuki reset']
handler.tags = ['ai']
handler.command = /^(yuki)$/i

export default handler
