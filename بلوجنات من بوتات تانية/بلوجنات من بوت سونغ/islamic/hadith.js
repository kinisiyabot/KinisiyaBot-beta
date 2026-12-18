import { rand } from '../lib/kit.js'

const HADITHS = [
    ['Actions are judged by intentions.', 'Bukhari & Muslim'],
    ['The best of you are those who are best to their families.', 'Tirmidhi'],
    ['None of you truly believes until he loves for his brother what he loves for himself.', 'Bukhari & Muslim'],
    ['Whoever believes in Allah and the Last Day, let him speak good or remain silent.', 'Bukhari & Muslim'],
    ['Allah does not look at your appearance or wealth, but at your hearts and deeds.', 'Muslim'],
    ['Make things easy and do not make them difficult.', 'Bukhari'],
    ['The strong is not the one who overcomes people, but the one who controls himself when angry.', 'Bukhari & Muslim'],
    ['A kind word is charity.', 'Bukhari'],
    ['He who does not thank people does not thank Allah.', 'Abu Dawud'],
    ['Cleanliness is half of faith.', 'Muslim'],
]

const handler = async (m) => {
    const [text, source] = rand(HADITHS)
    await m.reply(`📜 *Hadith*\n"${text}"\n\n— ${source}`)
}

handler.help = ['hadith']
handler.tags = ['tools']
handler.command = /^(hadith)$/i

export default handler
