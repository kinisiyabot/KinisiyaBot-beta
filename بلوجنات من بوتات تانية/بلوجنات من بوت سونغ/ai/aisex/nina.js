import { createCharacter } from '../../lib/character.js'

// Nina: see lib/personas.js for the persona and the opening scene.
const handler = createCharacter({ key: 'nina' })

handler.help = ['nina <message>', 'nina image', 'nina video', 'nina reset']
handler.tags = ['ai']
handler.command = /^(nina)$/i

export default handler
