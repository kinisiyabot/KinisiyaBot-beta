import { createCharacter } from '../../lib/character.js'

// Iris: see lib/personas.js for the persona and the opening scene.
const handler = createCharacter({ key: 'iris' })

handler.help = ['iris <message>', 'iris image', 'iris video', 'iris reset']
handler.tags = ['ai']
handler.command = /^(iris)$/i

export default handler
