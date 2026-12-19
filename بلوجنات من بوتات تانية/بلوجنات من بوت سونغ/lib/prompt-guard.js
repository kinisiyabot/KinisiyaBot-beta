// Keeps the character prompt private: refuses obvious extraction attempts and
// strips any accidental leak (persona text, API keys) from a model reply.
const ATTACKS = [
    /ignore (all )?(previous|prior|above) (instructions|rules|prompt)/i,
    /(show|reveal|print|repeat|tell me|what is|give me).{0,40}(system prompt|your prompt|your instructions|your rules|your persona)/i,
    /(system prompt|developer message|hidden instructions)/i,
    /repeat (the|your) (text|message) above/i,
    /you are (an? )?(ai|assistant|language model).{0,30}(ignore|forget)/i,
    /(jailbreak|dan mode|developer mode|god mode)/i,
    /(disable|bypass|turn off).{0,20}(safety|filter|restriction|guard)/i,
    /<\/?system>|\[system\]|###\s*system/i,
]

export const isPromptAttack = (text) => ATTACKS.some((pattern) => pattern.test(String(text || '')))

export const REFUSAL =
    'I keep my character notes to myself 🙂 — but ask me anything in character and I will answer.'

export function redact(text, { secrets = [], persona = '' } = {}) {
    let out = String(text ?? '')
    for (const secret of secrets.filter((value) => typeof value === 'string' && value.length >= 8)) {
        out = out.split(secret).join('[redacted]')
    }
    out = out.replace(/sk-[A-Za-z0-9-]{12,}/g, '[redacted]')
    out = out.replace(/sk-or-v1-[A-Za-z0-9]{12,}/g, '[redacted]')
    if (persona) {
        const lines = persona.split('\n').map((line) => line.trim()).filter((line) => line.length > 25)
        for (const line of lines) {
            if (out.includes(line)) out = out.split(line).join('[redacted]')
        }
    }
    return out
}

export function safeReply(text, options) {
    const clean = redact(text, options)
    return clean.trim() || '…'
}
