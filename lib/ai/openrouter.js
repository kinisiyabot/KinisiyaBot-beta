import fs from 'fs';
import path from 'path';
import axios from 'axios';

const FREE_MODELS = [
    'nvidia/nemotron-3-ultra-550b-a55b:free',
    'google/gemma-4-26b-a4b-it:free',
    'meta/muse-ember-1.1:free',
];

function readKey() {
    if (process.env.OPENROUTER_API_KEY) return process.env.OPENROUTER_API_KEY.trim();
    try {
        return fs.readFileSync(path.join(process.cwd(), 'session', 'openrouter.key'), 'utf8').trim();
    } catch {
        return '';
    }
}

export function openRouterEnabled() {
    return Boolean(readKey());
}

async function request(key, model, question) {
    const res = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        { model, messages: [{ role: 'user', content: question }], max_tokens: 900 },
        {
            headers: {
                Authorization: `Bearer ${key}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://github.com/kinisiyabot/KinisiyaBot-beta',
                'X-Title': 'KINISIYA BOT',
            },
            timeout: 45000,
        }
    );
    return res.data?.choices?.[0]?.message?.content?.trim() || '';
}

export async function askOpenRouter(question, model) {
    const key = readKey();
    if (!key) throw new Error('OPENROUTER_API_KEY غير مضبوط');

    const models = [process.env.OPENROUTER_MODEL, model, ...FREE_MODELS].filter(Boolean);
    let lastError = 'فشل الاتصال بـ OpenRouter';

    for (const name of [...new Set(models)]) {
        try {
            const answer = await request(key, name, question);
            if (answer) return answer;
        } catch (err) {
            lastError = err.response?.data?.error?.message || err.message || lastError;
        }
    }
    throw new Error(lastError);
}
