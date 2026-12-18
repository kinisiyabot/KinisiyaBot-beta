import { rand } from '../lib/kit.js'

const DUAS = [
    ['O Allah, I ask You for guidance, piety, chastity and contentment.', 'Muslim'],
    ['O Allah, help me remember You, thank You, and worship You properly.', 'Abu Dawud'],
    ['O Allah, I seek refuge in You from anxiety and sorrow.', 'Bukhari'],
    ['O Allah, suffice me with what You have made lawful instead of what You forbade.', 'Tirmidhi'],
    ['O Allah, make me among those who repent and among those who purify themselves.', 'Tirmidhi'],
    ['O Allah, I ask You for knowledge that benefits, provision that is good, and deeds that are accepted.', 'Ibn Majah'],
    ['O Allah, do not leave me to myself even for a blink of an eye.', 'Abu Dawud'],
    ['O Allah, forgive me, have mercy on me, guide me, protect me, provide for me and heal me.', 'Muslim'],
    ['O Allah, I seek refuge in You from the punishment of the grave.', 'Muslim'],
    ['O Allah, make my speech truthful, my heart humble and my actions sincere.', 'Tabarani'],
]

const handler = async (m) => {
    const [text, source] = rand(DUAS)
    await m.reply(`🤲 *Dua*\n${text}\n\n— ${source}`)
}

handler.help = ['dua']
handler.tags = ['tools']
handler.command = /^(dua|supplication)$/i

export default handler
