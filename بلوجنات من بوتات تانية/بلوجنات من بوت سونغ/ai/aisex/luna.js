import { createCharacter } from '../../lib/character.js'

// Luna: see lib/personas.js for the persona and the opening scene.
const handler = createCharacter({ key: 'luna' })

handler.help = ['luna <message>', 'luna image', 'luna video', 'luna reset']
handler.tags = ['ai']
handler.command = /^(luna)$/i

export default handler
