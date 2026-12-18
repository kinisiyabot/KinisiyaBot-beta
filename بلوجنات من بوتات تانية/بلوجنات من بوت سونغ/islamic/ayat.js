import { rand } from '../lib/kit.js'

const AYAT = [
    ['Indeed, with hardship comes ease.', 'Ash-Sharh 94:6'],
    ['And He found you lost and guided you.', 'Ad-Duha 93:7'],
    ['So remember Me; I will remember you.', 'Al-Baqarah 2:152'],
    ['And whoever relies upon Allah — then He is sufficient for him.', 'At-Talaq 65:3'],
    ['Verily, in the remembrance of Allah do hearts find rest.', 'Ar-Rad 13:28'],
    ['Allah does not burden a soul beyond that it can bear.', 'Al-Baqarah 2:286'],
    ['And be patient; indeed, Allah is with the patient.', 'Al-Anfal 8:46'],
    ['Say: My Lord, increase me in knowledge.', 'Ta-Ha 20:114'],
    ['And do good; indeed, Allah loves the doers of good.', 'Al-Baqarah 2:195'],
    ['Perhaps you hate a thing and it is good for you.', 'Al-Baqarah 2:216'],
]

const handler = async (m) => {
    const [text, reference] = rand(AYAT)
    await m.reply(`📖 *Quran*\n"${text}"\n\n— ${reference}`)
}

handler.help = ['ayat']
handler.tags = ['tools']
handler.command = /^(ayat|verse)$/i

export default handler
