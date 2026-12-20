import { createCharacter } from '../../lib/character.js'

// Freya: see lib/personas.js for the persona and the opening scene.
const handler = createCharacter({ key: 'freya' })

handler.help = ['freya <message>', 'freya image', 'freya video', 'freya reset']
handler.tags = ['ai']
handler.command = /^(freya)$/i

export default handler
