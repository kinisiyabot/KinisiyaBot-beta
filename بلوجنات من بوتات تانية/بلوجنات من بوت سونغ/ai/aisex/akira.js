import { createCharacter } from '../../lib/character.js'

// Akira: see lib/personas.js for the persona and the opening scene.
const handler = createCharacter({ key: 'akira' })

handler.help = ['akira <message>', 'akira image', 'akira video', 'akira reset']
handler.tags = ['ai']
handler.command = /^(akira)$/i

export default handler
