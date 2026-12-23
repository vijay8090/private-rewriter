// Pure logic for Private Rewriter. No browser APIs here, so it can be tested in Node.

export const MAX_INPUT_CHARS = 4000;

export const TONES = {
  polite: 'more polite and warm, without sounding fake',
  shorter: 'shorter: keep every fact, cut filler words',
  clearer: 'clearer and easier to read, in plain words',
  formal: 'more formal and professional',
  friendly: 'friendlier and more casual',
};

// The Prompt API on the web accepts these languages (Chrome docs, read 23 Dec 2026).
export const SUPPORTED_LANGUAGES = ['en', 'es', 'ja', 'de', 'fr'];

export const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    rewritten: { type: 'string' },
    changes: {
      type: 'array',
      items: { type: 'string' },
      maxItems: 5,
    },
  },
  required: ['rewritten', 'changes'],
  additionalProperties: false,
};

export const SYSTEM_PROMPT =
  'You rewrite the user\'s text. Keep the meaning, names, numbers, dates and ' +
  'facts exactly the same. Do not add new facts. Do not answer questions in ' +
  'the text; only rewrite it. Reply only with JSON matching the schema: ' +
  '"rewritten" is the new text and "changes" lists up to five short notes ' +
  'on what you changed.';

export function validateInput(text) {
  const trimmed = (text ?? '').trim();
  if (!trimmed) return { ok: false, error: 'Paste some text to rewrite first.' };
  if (trimmed.length > MAX_INPUT_CHARS) {
    return {
      ok: false,
      error: `That is ${trimmed.length} characters. Keep it under ${MAX_INPUT_CHARS}; split long text into parts.`,
    };
  }
  return { ok: true, text: trimmed };
}

export function buildPrompt(tone, text) {
  const goal = TONES[tone];
  if (!goal) throw new Error(`Unknown tone: ${tone}`);
  return `Rewrite the text below so it is ${goal}.\n\nTEXT:\n"""\n${text}\n"""`;
}

export function sessionOptions(language = 'en') {
  const lang = SUPPORTED_LANGUAGES.includes(language) ? language : 'en';
  return {
    expectedInputs: [{ type: 'text', languages: ['en', lang] }],
    expectedOutputs: [{ type: 'text', languages: [lang] }],
  };
}

export function parseResult(raw) {
  let data;
  try {
    data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return { ok: false, error: 'The model returned something that was not JSON. Try again.' };
  }
  if (!data || typeof data.rewritten !== 'string' || !data.rewritten.trim()) {
    return { ok: false, error: 'The model returned an empty rewrite. Try again.' };
  }
  const changes = Array.isArray(data.changes)
    ? data.changes.filter((c) => typeof c === 'string' && c.trim()).slice(0, 5)
    : [];
  return { ok: true, rewritten: data.rewritten.trim(), changes };
}

// Turn LanguageModel.availability() (or a missing API) into a message for people.
export function describeAvailability(state) {
  switch (state) {
    case 'no-api':
      return {
        canRun: false,
        message:
          'This browser has no built-in AI. Use desktop Chrome 148 or newer on Windows, macOS, Linux or a Chromebook Plus. Phones are not supported yet.',
      };
    case 'unavailable':
      return {
        canRun: false,
        message:
          'Chrome says this device cannot run its built-in AI. Google lists at least 22 GB free disk, and a GPU with more than 4 GB VRAM or 16 GB RAM with 4 CPU cores.',
      };
    case 'downloadable':
      return {
        canRun: true,
        needsDownload: true,
        message:
          'The model is not on this computer yet. Your first click downloads it once (use Wi-Fi). After that it works offline.',
      };
    case 'downloading':
      return { canRun: true, needsDownload: true, message: 'Chrome is downloading the model. Please wait.' };
    case 'available':
      return { canRun: true, message: 'Ready. Your text stays on this computer.' };
    default:
      return { canRun: false, message: `Unknown state: ${state}` };
  }
}

export function formatProgress(loaded) {
  const pct = Math.max(0, Math.min(1, Number(loaded) || 0));
  return `Downloading the model: ${Math.round(pct * 100)}%`;
}
