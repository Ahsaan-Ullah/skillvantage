// OpenRouter client — the API key never leaves the backend.
const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'anthropic/claude-haiku-5.5';
const DEFAULT_TIMEOUT_MS = 20000;

export const AI_FALLBACK_MESSAGE =
  'SkillBot is taking a break right now (AI unavailable). Showing best matches from our matching engine instead.';

export class AIError extends Error {}

// The UI is emoji-free; models sometimes add them anyway.
const EMOJI_RE = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}\u{20E3}]/gu;
export const stripEmoji = (text) => text.replace(EMOJI_RE, '').replace(/[ \t]{2,}/g, ' ').replace(/ +([.,!?])/g, '$1').trim();

export const aiConfigured = () => Boolean(process.env.OPENROUTER_API_KEY);

/** Sends a chat completion and returns the assistant's text. Throws AIError on any failure. */
export async function chatCompletion(messages, { maxTokens = 800, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  if (!aiConfigured()) throw new AIError('OPENROUTER_API_KEY is not set');
  let res;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'X-Title': 'Skillvantage',
      },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
        messages,
        max_tokens: maxTokens,
        temperature: 0.4,
        // Short structured tasks: hidden reasoning can consume the whole max_tokens budget and leave content empty.
        reasoning: { enabled: false },
      }),
    });
  } catch (err) {
    throw new AIError(err.name === 'TimeoutError' ? `AI timed out after ${timeoutMs}ms` : `AI request failed: ${err.message}`);
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new AIError(`OpenRouter ${res.status}: ${body.slice(0, 200)}`);
  }
  const data = await res.json();
  const text = stripEmoji(data.choices?.[0]?.message?.content ?? '');
  if (!text) throw new AIError('AI returned an empty response');
  return text;
}

/**
 * Like chatCompletion, but parses a JSON object out of the reply (tolerates ```json fences / extra prose).
 * JSON is requested via the prompt; OpenRouter's response_format truncated replies from some models.
 */
export async function chatJSON(messages, opts) {
  const text = await chatCompletion(messages, opts);
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) throw Object.assign(new AIError('AI did not return JSON'), { raw: text.slice(0, 300) });
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    throw Object.assign(new AIError('AI returned malformed JSON'), { raw: text.slice(0, 300) });
  }
}
