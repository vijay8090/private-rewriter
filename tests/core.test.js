import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_INPUT_CHARS,
  TONES,
  buildPrompt,
  describeAvailability,
  formatProgress,
  parseResult,
  sessionOptions,
  validateInput,
} from '../src/core.js';

test('validateInput rejects empty and too-long text', () => {
  assert.equal(validateInput('   ').ok, false);
  assert.equal(validateInput(undefined).ok, false);
  assert.equal(validateInput('x'.repeat(MAX_INPUT_CHARS + 1)).ok, false);
  assert.deepEqual(validateInput('  hi  '), { ok: true, text: 'hi' });
});

test('buildPrompt includes the tone goal and the text, and rejects unknown tones', () => {
  const p = buildPrompt('shorter', 'Please send the file by 5 pm.');
  assert.match(p, /shorter/);
  assert.match(p, /Please send the file by 5 pm\./);
  assert.throws(() => buildPrompt('angry', 'x'), /Unknown tone/);
  for (const tone of Object.keys(TONES)) assert.ok(buildPrompt(tone, 'a'));
});

test('sessionOptions falls back to English for unsupported languages', () => {
  assert.deepEqual(sessionOptions('fr').expectedOutputs, [{ type: 'text', languages: ['fr'] }]);
  assert.deepEqual(sessionOptions('hi').expectedOutputs, [{ type: 'text', languages: ['en'] }]);
});

test('parseResult accepts good JSON and trims the change list to five', () => {
  const raw = JSON.stringify({ rewritten: ' Hello ', changes: ['a', 'b', '', 'c', 'd', 'e', 'f', 3] });
  const r = parseResult(raw);
  assert.equal(r.ok, true);
  assert.equal(r.rewritten, 'Hello');
  assert.deepEqual(r.changes, ['a', 'b', 'c', 'd', 'e']);
});

test('parseResult reports bad or empty output', () => {
  assert.equal(parseResult('not json').ok, false);
  assert.equal(parseResult(JSON.stringify({ rewritten: '  ', changes: [] })).ok, false);
  assert.equal(parseResult(JSON.stringify({ changes: [] })).ok, false);
});

test('describeAvailability covers every state', () => {
  assert.equal(describeAvailability('no-api').canRun, false);
  assert.equal(describeAvailability('unavailable').canRun, false);
  assert.equal(describeAvailability('downloadable').needsDownload, true);
  assert.equal(describeAvailability('downloading').canRun, true);
  assert.equal(describeAvailability('available').canRun, true);
  assert.equal(describeAvailability('weird').canRun, false);
});

test('formatProgress clamps and rounds', () => {
  assert.equal(formatProgress(0.426), 'Downloading the model: 43%');
  assert.equal(formatProgress(5), 'Downloading the model: 100%');
  assert.equal(formatProgress('x'), 'Downloading the model: 0%');
});
