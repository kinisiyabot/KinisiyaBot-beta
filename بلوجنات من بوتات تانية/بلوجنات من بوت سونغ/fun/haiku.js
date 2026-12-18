import { rand } from '../lib/kit.js'

const LINES = {
    5: [
        'quiet morning rain',
        'a cat on the roof',
        'cold tea on the desk',
        'traffic hums below',
        'one lamp in the dark',
        'fresh bread in the air',
        'your voice through the phone',
    ],
    7: [
        'the city forgets my name',
        'old photos warm in my hand',
        'the kettle sings to no one',
        'a thousand small promises',
        'moonlight spills across the floor',
        'the last train leaves without us',
        'your laughter fills the hallway',
    ],
}

const handler = async (m) => {
    await m.reply(`🍃 *Haiku*\n${rand(LINES[5])}\n${rand(LINES[7])}\n${rand(LINES[5])}`)
}

handler.help = ['haiku']
handler.tags = ['fun']
handler.command = /^(haiku)$/i

export default handler
