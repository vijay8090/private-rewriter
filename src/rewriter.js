// Talks to Chrome's built-in Prompt API (LanguageModel). The API object is passed in,
// so tests can hand it a fake one.
import {
  RESPONSE_SCHEMA,
  SYSTEM_PROMPT,
  buildPrompt,
  describeAvailability,
  parseResult,
  sessionOptions,
  validateInput,
} from './core.js';

export async function checkAvailability(api, language = 'en') {
  if (!api || typeof api.availability !== 'function') return describeAvailability('no-api');
  const state = await api.availability(sessionOptions(language));
  return { state, ...describeAvailability(state) };
}

// Create the session once, on a user click (Chrome needs a click before a first download).
export async function createSession(api, { language = 'en', onProgress } = {}) {
  return api.create({
    ...sessionOptions(language),
    initialPrompts: [{ role: 'system', content: SYSTEM_PROMPT }],
    monitor(m) {
      if (onProgress) m.addEventListener('downloadprogress', (e) => onProgress(e.loaded));
    },
  });
}

export async function rewrite(session, tone, text, { signal } = {}) {
  const input = validateInput(text);
  if (!input.ok) return input;
  // Clone so every rewrite starts from the same clean system prompt.
  const s = typeof session.clone === 'function' ? await session.clone() : session;
  try {
    const raw = await s.prompt(buildPrompt(tone, input.text), {
      responseConstraint: RESPONSE_SCHEMA,
      signal,
    });
    return parseResult(raw);
  } finally {
    if (s !== session && typeof s.destroy === 'function') s.destroy();
  }
}
