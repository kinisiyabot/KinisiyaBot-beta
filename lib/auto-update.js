import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';

const exec = promisify(execFile);

export const DEFAULT_REPO = 'kinisiyabot/KinisiyaBot-beta';

const statePath = (root) => path.join(root, 'session', 'autoupdate.json');

export function readState(root = process.cwd()) {
    try {
        return JSON.parse(fs.readFileSync(statePath(root), 'utf8'));
    } catch {
        return {};
    }
}

export function writeState(state, root = process.cwd()) {
    fs.mkdirSync(path.dirname(statePath(root)), { recursive: true });
    fs.writeFileSync(statePath(root), JSON.stringify(state, null, 2));
}

export function githubToken(root = process.cwd()) {
    if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
    try {
        return fs.readFileSync(path.join(root, 'session', 'github.token'), 'utf8').trim();
    } catch {
        return '';
    }
}

export async function latestCommit({ repo = DEFAULT_REPO, token = '', fetchImpl = fetch } = {}) {
    const res = await fetchImpl(`https://api.github.com/repos/${repo}/commits?per_page=1`, {
        headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'kinisiya-bot',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);

    const [commit] = await res.json();
    if (!commit?.sha) throw new Error('GitHub returned no commit');

    return {
        sha: commit.sha,
        short: commit.sha.slice(0, 7),
        message: String(commit.commit?.message || '').split('\n')[0],
        date: commit.commit?.author?.date || '',
        url: commit.html_url || '',
    };
}

export function shouldPrompt(state = {}, commit) {
    if (!commit?.sha) return false;
    if (commit.sha === state.applied) return false;
    if (commit.sha === state.skipped) return false;
    return true;
}

export async function currentSha({ root = process.cwd(), runner = exec } = {}) {
    const { stdout } = await runner('git', ['rev-parse', 'HEAD'], { cwd: root, timeout: 20000 });
    return stdout.trim();
}

export async function applyUpdate({ root = process.cwd(), branch = 'main', runner = exec } = {}) {
    const git = (...args) => runner('git', args, { cwd: root, timeout: 180000 });
    const before = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

    await git('fetch', 'origin', branch);
    const { stdout: oldOut } = await git('rev-parse', 'HEAD');
    await git('reset', '--hard', `origin/${branch}`);
    const { stdout: newOut } = await git('rev-parse', 'HEAD');

    const after = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    const depsChanged = JSON.stringify(before.dependencies || {}) !== JSON.stringify(after.dependencies || {});
    if (depsChanged) await runner('npm', ['install', '--no-audit', '--no-fund'], { cwd: root, timeout: 900000 });

    return { oldSha: oldOut.trim(), newSha: newOut.trim(), depsChanged };
}
