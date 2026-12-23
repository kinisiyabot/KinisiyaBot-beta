import fs from 'fs'
import { cleanup, cookieArgs, downloadFailure, firstFile, mimeOf, searchTarget, workDir, ytdlp } from '../lib/media.js'
import { usage } from '../lib/kit.js'

// No --audio-format: conversion needs ffmpeg, and m4a/webm play fine as audio.
const handler = async (m, { conn, args, usedPrefix, command }) => {
    const query = args.join(' ').trim()
    if (!query) return usage(m, usedPrefix, command, '<title or url>')

    const dir = workDir()
    try {
        await m.react('🎧')
        await ytdlp([...cookieArgs(), '-f', 'ba[ext=m4a]/ba/b', '--no-playlist', '--max-filesize', '40M', '-o', `${dir}/%(id)s.%(ext)s`, searchTarget(query)])
        const file = firstFile(dir)
        if (!file) return m.reply('❌ Nothing was downloaded.')
        await conn.sendMessage(
            m.chat,
            { audio: fs.readFileSync(file), mimetype: mimeOf(file), fileName: file.split('/').pop() },
            { quoted: m }
        )
        await m.react('✅')
    } catch (error) {
        await m.react('❌')
        await m.reply(`❌ Audio download failed: ${downloadFailure(error)}`)
    } finally {
        cleanup(dir)
    }
}

handler.help = ['dlmp3 <title or url>']
handler.tags = ['download']
handler.command = /^(dlmp3|song)$/i

export default handler
