import { rand } from '../lib/kit.js'

const NAMES = [
    ['Ar-Rahman', 'The Most Compassionate'], ['Ar-Rahim', 'The Most Merciful'], ['Al-Malik', 'The King'],
    ['Al-Quddus', 'The Most Holy'], ['As-Salam', 'The Source of Peace'], ['Al-Mumin', 'The Guarantor of Faith'],
    ['Al-Aziz', 'The Almighty'], ['Al-Jabbar', 'The Compeller'], ['Al-Mutakabbir', 'The Supreme'],
    ['Al-Khaliq', 'The Creator'], ['Al-Bari', 'The Originator'], ['Al-Musawwir', 'The Fashioner'],
    ['Al-Ghaffar', 'The Ever-Forgiving'], ['Al-Qahhar', 'The All-Prevailing'], ['Al-Wahhab', 'The Bestower'],
    ['Ar-Razzaq', 'The Provider'], ['Al-Fattah', 'The Opener'], ['Al-Alim', 'The All-Knowing'],
    ['Al-Qabid', 'The Withholder'], ['Al-Basit', 'The Extender'], ['Al-Khafid', 'The Abaser'],
    ['Ar-Rafi', 'The Exalter'], ['Al-Muizz', 'The Honorer'], ['Al-Mudhill', 'The Humiliator'],
    ['As-Sami', 'The All-Hearing'], ['Al-Basir', 'The All-Seeing'], ['Al-Hakam', 'The Judge'],
    ['Al-Adl', 'The Just'], ['Al-Latif', 'The Subtle'], ['Al-Khabir', 'The All-Aware'],
    ['Al-Halim', 'The Forbearing'], ['Al-Azim', 'The Magnificent'], ['Al-Ghafur', 'The Forgiving'],
    ['Ash-Shakur', 'The Appreciative'], ['Al-Ali', 'The Most High'], ['Al-Kabir', 'The Most Great'],
    ['Al-Hafiz', 'The Preserver'], ['Al-Muqit', 'The Nourisher'], ['Al-Hasib', 'The Reckoner'],
    ['Al-Jalil', 'The Majestic'], ['Al-Karim', 'The Generous'], ['Ar-Raqib', 'The Watchful'],
    ['Al-Mujib', 'The Responsive'], ['Al-Wasi', 'The All-Encompassing'], ['Al-Hakim', 'The Wise'],
    ['Al-Wadud', 'The Loving'], ['Al-Majid', 'The Glorious'], ['Al-Baith', 'The Resurrector'],
    ['Ash-Shahid', 'The Witness'], ['Al-Haqq', 'The Truth'], ['Al-Wakil', 'The Trustee'],
    ['Al-Qawiyy', 'The All-Strong'], ['Al-Matin', 'The Firm'], ['Al-Waliyy', 'The Protecting Friend'],
    ['Al-Hamid', 'The Praiseworthy'], ['Al-Muhsi', 'The Accounter'], ['Al-Mubdi', 'The Initiator'],
    ['Al-Muid', 'The Restorer'], ['Al-Muhyi', 'The Giver of Life'], ['Al-Mumit', 'The Bringer of Death'],
    ['Al-Hayy', 'The Ever-Living'], ['Al-Qayyum', 'The Self-Subsisting'], ['Al-Wajid', 'The Finder'],
    ['Al-Majid', 'The Noble'], ['Al-Wahid', 'The One'], ['Al-Ahad', 'The Unique'],
    ['As-Samad', 'The Eternal'], ['Al-Qadir', 'The Able'], ['Al-Muqtadir', 'The Omnipotent'],
    ['Al-Muqaddim', 'The Expediter'], ['Al-Muakhkhir', 'The Delayer'], ['Al-Awwal', 'The First'],
    ['Al-Akhir', 'The Last'], ['Az-Zahir', 'The Manifest'], ['Al-Batin', 'The Hidden'],
    ['Al-Wali', 'The Governor'], ['Al-Mutaali', 'The Most Exalted'], ['Al-Barr', 'The Source of Goodness'],
    ['At-Tawwab', 'The Ever-Accepting of Repentance'], ['Al-Muntaqim', 'The Avenger'], ['Al-Afuww', 'The Pardoner'],
    ['Ar-Rauf', 'The Kind'], ['Malik-ul-Mulk', 'Master of the Kingdom'], ['Dhul-Jalali wal-Ikram', 'Lord of Majesty and Generosity'],
    ['Al-Muqsit', 'The Equitable'], ['Al-Jami', 'The Gatherer'], ['Al-Ghaniyy', 'The Self-Sufficient'],
    ['Al-Mughni', 'The Enricher'], ['Al-Mani', 'The Preventer'], ['Ad-Darr', 'The Distresser'],
    ['An-Nafi', 'The Benefactor'], ['An-Nur', 'The Light'], ['Al-Hadi', 'The Guide'],
    ['Al-Badi', 'The Incomparable Originator'], ['Al-Baqi', 'The Everlasting'], ['Al-Warith', 'The Inheritor'],
    ['Ar-Rashid', 'The Guide to the Right Path'], ['As-Sabur', 'The Patient'],
]

const handler = async (m, { args }) => {
    if (args.length) {
        const index = Number(args[0])
        if (Number.isInteger(index) && index >= 1 && index <= NAMES.length) {
            const [name, meaning] = NAMES[index - 1]
            return m.reply(`✨ *${index}. ${name}*\n${meaning}`)
        }
        const query = args.join(' ').toLowerCase()
        const found = NAMES.filter(([name, meaning]) => name.toLowerCase().includes(query) || meaning.toLowerCase().includes(query))
        if (!found.length) return m.reply('❌ No name matched.')
        return m.reply(found.slice(0, 10).map(([name, meaning], i) => `• ${name} — ${meaning}`).join('\n'))
    }
    const [name, meaning] = rand(NAMES)
    await m.reply(`✨ *Name of Allah*\n${name}\n_${meaning}_\n\nUse .asmaa <1-99> or .asmaa <word> to search.`)
}

handler.help = ['asmaa [number|word]']
handler.tags = ['tools']
handler.command = /^(asmaa|asma|99names)$/i

export default handler
