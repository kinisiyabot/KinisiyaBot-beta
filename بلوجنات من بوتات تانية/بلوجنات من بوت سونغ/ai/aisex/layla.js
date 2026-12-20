import { createCharacter } from '../../lib/character.js'

// Layla: see lib/personas.js for the persona and the opening scene.
const handler = createCharacter({ key: 'layla' })

handler.help = ['layla <message>', 'layla image', 'layla video', 'layla reset']
handler.tags = ['ai']
handler.command = /^(layla)$/i

export default handler
