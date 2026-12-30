import { createEditHandler } from '../lib/edit-search.js'

const handler = createEditHandler('كوره')

handler.help = ['ايديت-كوره <اسم>']
handler.tags = ['search']
handler.command = /^ايديت-كوره$/i

export default handler
