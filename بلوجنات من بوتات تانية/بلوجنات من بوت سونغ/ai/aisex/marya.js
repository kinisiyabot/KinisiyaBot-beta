import { createCharacter } from '../../lib/character.js'

// Marya: see lib/personas.js for the persona and the opening scene.
const handler = createCharacter({ key: 'marya' })

handler.help = ['marya <message>', 'marya image', 'marya video', 'marya reset']
handler.tags = ['ai']
handler.command = /^(marya)$/i

export default handler
