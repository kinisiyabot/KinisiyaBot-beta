import assert from 'node:assert/strict'
import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { applyUpdate, latestCommit, readState, shouldPrompt, writeState } from '../lib/auto-update.js'

const git = (cwd, ...args) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' }).trim()

const commit = (cwd, message) => {
  git(cwd, 'add', '-A')
  git(cwd, 'commit', '-m', message)
  return git(cwd, 'rev-parse', 'HEAD')
}

test('shouldPrompt ignores the applied commit and the skipped one', () => {
  const commitA = { sha: 'aaa' }
  assert.equal(shouldPrompt({}, commitA), true)
  assert.equal(shouldPrompt({ applied: 'aaa' }, commitA), false)
  assert.equal(shouldPrompt({ skipped: 'aaa' }, commitA), false)
  assert.equal(shouldPrompt({ applied: 'bbb', skipped: 'ccc' }, commitA), true)
  assert.equal(shouldPrompt({}, null), false)
})

test('state survives a write/read roundtrip', () => {
  const root = mkdtempSync(join(tmpdir(), 'autoupdate-state-'))
  writeState({ applied: 'deadbeef', skipped: 'cafe' }, root)
  assert.deepEqual(readState(root), { applied: 'deadbeef', skipped: 'cafe' })
  assert.deepEqual(readState(join(root, 'missing')), {})
})

test('latestCommit reads the newest commit of the repository', async (t) => {
  let commitInfo
  try {
    commitInfo = await latestCommit({ repo: 'kinisiyabot/KinisiyaBot-beta' })
  } catch (error) {
    return t.skip(`GitHub unreachable: ${error.message}`)
  }
  assert.match(commitInfo.sha, /^[0-9a-f]{40}$/)
  assert.equal(commitInfo.short, commitInfo.sha.slice(0, 7))
  assert.equal(typeof commitInfo.message, 'string')
})

test('applyUpdate moves the work tree to origin/main and reinstalls changed deps', async () => {
  const root = mkdtempSync(join(tmpdir(), 'autoupdate-git-'))
  const origin = join(root, 'origin.git')
  const work = join(root, 'work')

  execFileSync('git', ['init', '--bare', '-b', 'main', origin])
  execFileSync('git', ['clone', origin, work])
  writeFileSync(join(work, 'package.json'), JSON.stringify({ name: 'x', dependencies: { a: '1.0.0' } }))
  const first = commit(work, 'first')
  git(work, 'push', '-u', 'origin', 'main')

  const other = join(root, 'other')
  execFileSync('git', ['clone', origin, other])
  writeFileSync(join(other, 'package.json'), JSON.stringify({ name: 'x', dependencies: { a: '2.0.0' } }))
  writeFileSync(join(other, 'new-file.txt'), 'hello')
  const second = commit(other, 'second')
  git(other, 'push', 'origin', 'main')

  const npmCalls = []
  const runner = async (cmd, args, options) => {
    if (cmd === 'npm') {
      npmCalls.push(args.join(' '))
      return { stdout: '', stderr: '' }
    }
    return { stdout: execFileSync(cmd, args, { ...options, encoding: 'utf8' }), stderr: '' }
  }

  const result = await applyUpdate({ root: work, runner })

  assert.equal(result.oldSha, first)
  assert.equal(result.newSha, second)
  assert.equal(result.depsChanged, true)
  assert.equal(npmCalls.length, 1, 'npm install must run once when dependencies change')
  assert.equal(git(work, 'rev-parse', 'HEAD'), second)
  assert.equal(readFileSync(join(work, 'new-file.txt'), 'utf8'), 'hello')
})

test('applyUpdate skips npm install when dependencies are unchanged', async () => {
  const root = mkdtempSync(join(tmpdir(), 'autoupdate-git-'))
  const origin = join(root, 'origin.git')
  const work = join(root, 'work')

  execFileSync('git', ['init', '--bare', '-b', 'main', origin])
  execFileSync('git', ['clone', origin, work])
  writeFileSync(join(work, 'package.json'), JSON.stringify({ name: 'x', dependencies: { a: '1.0.0' } }))
  commit(work, 'first')
  git(work, 'push', '-u', 'origin', 'main')

  const other = join(root, 'other')
  execFileSync('git', ['clone', origin, other])
  writeFileSync(join(other, 'readme.md'), 'docs only')
  const second = commit(other, 'docs')
  git(other, 'push', 'origin', 'main')

  const npmCalls = []
  const runner = async (cmd, args, options) => {
    if (cmd === 'npm') {
      npmCalls.push(args.join(' '))
      return { stdout: '', stderr: '' }
    }
    return { stdout: execFileSync(cmd, args, { ...options, encoding: 'utf8' }), stderr: '' }
  }

  const result = await applyUpdate({ root: work, runner })

  assert.equal(result.newSha, second)
  assert.equal(result.depsChanged, false)
  assert.equal(npmCalls.length, 0)
})
