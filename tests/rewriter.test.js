// Tests the Prompt API wiring with a fake LanguageModel. The real Gemini Nano model
// only exists inside desktop Chrome, so it is NOT exercised here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RESPONSE_SCHEMA, SYSTEM_PROMPT } from '../src/core.js';
import { checkAvailability, createSession, rewrite } from '../src/rewriter.js';

function fakeApi({ state = 'available', reply } = {}) {
  const calls = { availability: [], create: [], prompts: [], destroyed: 0 };
  const makeSession = () => ({
    async prompt(text, opts) {
      calls.prompts.push({ text, opts });
      return reply ?? JSON.stringify({ rewritten: 'Could you send it today?', changes: ['Softer ask'] });
    },
    async clone() { return makeSession(); },
    destroy() { calls.destroyed++; },
  });
  return {
    calls,
    async availability(opts) { calls.availability.push(opts); return state; },
    async create(opts) {
      calls.create.push(opts);
      const listeners = {};
      opts.monitor?.({ addEventListener: (n, fn) => { listeners[n] = fn; } });
      listeners.downloadprogress?.({ loaded: 0.5 });
      return makeSession();
    },
  };
}

test('checkAvailability handles a browser with no API', async () => {
  const r = await checkAvailability(undefined);
  assert.equal(r.canRun, false);
  assert.match(r.message, /Chrome 148/);
});

test('checkAvailability passes the same language options it will use', async () => {
  const api = fakeApi({ state: 'downloadable' });
  const r = await checkAvailability(api, 'de');
  assert.equal(r.state, 'downloadable');
  assert.deepEqual(api.calls.availability[0].expectedOutputs, [{ type: 'text', languages: ['de'] }]);
});

test('createSession sets the system prompt and reports download progress', async () => {
  const api = fakeApi();
  const seen = [];
  await createSession(api, { onProgress: (p) => seen.push(p) });
  assert.equal(api.calls.create[0].initialPrompts[0].content, SYSTEM_PROMPT);
  assert.deepEqual(seen, [0.5]);
});

test('rewrite sends the JSON schema, parses the result and frees the clone', async () => {
  const api = fakeApi();
  const session = await createSession(api);
  const r = await rewrite(session, 'polite', 'Send it today.');
  assert.equal(r.ok, true);
  assert.equal(r.rewritten, 'Could you send it today?');
  assert.deepEqual(api.calls.prompts[0].opts.responseConstraint, RESPONSE_SCHEMA);
  assert.equal(api.calls.destroyed, 1);
});

test('rewrite does not call the model for empty input', async () => {
  const api = fakeApi();
  const session = await createSession(api);
  const r = await rewrite(session, 'polite', '   ');
  assert.equal(r.ok, false);
  assert.equal(api.calls.prompts.length, 0);
});

test('rewrite surfaces a bad model reply as an error', async () => {
  const api = fakeApi({ reply: 'oops' });
  const session = await createSession(api);
  const r = await rewrite(session, 'clearer', 'Some text');
  assert.equal(r.ok, false);
});
