import { rand } from '../lib/kit.js'

const ADHKAR = [
    ['SubhanAllahi wa bihamdihi, SubhanAllahil-Adhim', 'Glory be to Allah and praise Him; glory be to Allah the Magnificent. (100×)'],
    ['La ilaha illallah wahdahu la sharika lah', 'There is no god but Allah alone, without partner. (10×)'],
    ['Astaghfirullah wa atubu ilayh', 'I seek Allah\'s forgiveness and turn to Him in repentance. (100×)'],
    ['Allahumma salli wa sallim ala nabiyyina Muhammad', 'O Allah, send blessings and peace upon our Prophet Muhammad. (10×)'],
    ['Hasbunallahu wa nimal-wakil', 'Allah is sufficient for us, and He is the best disposer of affairs. (7×)'],
    ['La hawla wa la quwwata illa billah', 'There is no power or strength except with Allah. (100×)'],
    ['SubhanAllah, Alhamdulillah, Allahu Akbar', 'Glory to Allah, praise to Allah, Allah is the Greatest. (33× each)'],
    ['Bismillahilladhi la yadurru ma asmihi shay', 'In the name of Allah, with whose name nothing can harm. (3×)'],
]

const handler = async (m, { args }) => {
    const mode = (args[0] || '').toLowerCase()
    const pool = mode === 'evening' ? [...ADHKAR].reverse() : ADHKAR
    const [arabic, meaning] = rand(pool)
    await m.reply(`📿 *Adhkar (${mode === 'evening' ? 'evening' : 'morning'})*\n${arabic}\n\n_${meaning}_`)
}

handler.help = ['adhkar [morning|evening]']
handler.tags = ['tools']
handler.command = /^(adhkar|azkar)$/i

export default handler
