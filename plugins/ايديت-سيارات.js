import { createEditHandler } from '../lib/edit-search.js'

const handler = createEditHandler('سيارات')

handler.help = ['ايديت-سيارات <اسم>']
handler.tags = ['search']
handler.command = /^ايديت-سيارات$/i

export default handler
