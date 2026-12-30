import { createEditHandler } from '../lib/edit-search.js'

const handler = createEditHandler('اغنيه')

handler.help = ['ايديت-اغنيه <اسم>']
handler.tags = ['search']
handler.command = /^ايديت-اغنيه$/i

export default handler
