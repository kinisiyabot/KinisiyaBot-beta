import { rand } from '../lib/kit.js'

const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' }

const handler = async (m, { args }) => {
    const choice = (args[0] || '').toLowerCase()
    if (!BEATS[choice]) return m.reply('🎮 *Rock Paper Scissors*\nSend: .rps rock | paper | scissors')
    const bot = rand(Object.keys(BEATS))
    const result = choice === bot ? 'draw' : BEATS[choice] === bot ? 'win' : 'lose'
    const emoji = { rock: '🪨', paper: '📄', scissors: '✂️' }
    await m.reply(`🎮 *RPS*\nYou: ${emoji[choice]} ${choice}\nBot: ${emoji[bot]} ${bot}\n\n${result === 'win' ? '🏆 You win!' : result === 'lose' ? '💀 You lose.' : '🤝 Draw.'}`)
}

handler.help = ['rps <rock|paper|scissors>']
handler.tags = ['fun']
handler.command = /^(rps|rockpaperscissors)$/i

export default handler
