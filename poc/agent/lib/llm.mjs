import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readText } from './util.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROMPT_DIR = path.resolve(HERE, '..', 'prompts');

export function isLlmEnabled() {
    return Boolean(process.env.AI_API_KEY || process.env.OPENAI_API_KEY);
}

export function loadPrompt(name) {
    return readText(path.join(PROMPT_DIR, `${name}.md`));
}

/**
 * OpenAI-compatible chat completion. The PoC works fully without this; set
 * AI_API_KEY (or OPENAI_API_KEY) plus AI_BASE_URL/AI_MODEL to enable it.
 */
export async function llmComplete({ system, user, temperature = 0.1 }) {
    if (!isLlmEnabled()) throw new Error('No LLM API key configured.');
    const apiKey = process.env.AI_API_KEY ?? process.env.OPENAI_API_KEY;
    const baseUrl = (process.env.AI_BASE_URL ?? process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/$/, '');
    const model = process.env.AI_MODEL ?? process.env.OPENAI_MODEL ?? 'gpt-4o-mini';

    const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model,
            temperature,
            messages: [
                { role: 'system', content: system },
                { role: 'user', content: user },
            ],
        }),
        signal: AbortSignal.timeout(45_000),
    });

    if (!response.ok) {
        const body = await response.text();
        throw new Error(`LLM request failed (${response.status}): ${body.slice(0, 400)}`);
    }

    const payload = await response.json();
    return payload.choices?.[0]?.message?.content ?? '';
}

export async function tryLlm({ promptName, user }) {
    if (!isLlmEnabled()) return { enabled: false, text: '' };
    try {
        const text = await llmComplete({ system: loadPrompt(promptName), user });
        return { enabled: true, text: text.trim() };
    } catch (error) {
        return {
            enabled: true,
            text: `LLM enrichment failed and was skipped safely: ${error instanceof Error ? error.message : String(error)}`,
        };
    }
}
