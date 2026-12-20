import { createCharacter } from '../../lib/character.js'

// Nova: see lib/personas.js for the persona and the opening scene.
const handler = createCharacter({ key: 'nova' })

handler.help = ['nova <message>', 'nova image', 'nova video', 'nova reset']
handler.tags = ['ai']
handler.command = /^(nova)$/i

export default handler
