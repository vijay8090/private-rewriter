// Wires the page to the rewriter. Runs only in the browser.
import { TONES, formatProgress } from './core.js';
import { checkAvailability, createSession, rewrite } from './rewriter.js';

const $ = (id) => document.getElementById(id);
const api = globalThis.LanguageModel;
let session = null;

function setStatus(text) {
  $('status').textContent = text;
}

async function init() {
  const sel = $('tone');
  for (const [key, label] of Object.entries(TONES)) {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = key[0].toUpperCase() + key.slice(1) + ' — ' + label.split(':')[0];
    sel.append(opt);
  }
  const info = await checkAvailability(api, $('lang').value);
  setStatus(info.message);
  $('go').disabled = !info.canRun;
}

async function onRewrite() {
  $('go').disabled = true;
  $('out').value = '';
  $('changes').replaceChildren();
  try {
    if (!session) {
      session = await createSession(api, {
        language: $('lang').value,
        onProgress: (p) => setStatus(formatProgress(p)),
      });
    }
    setStatus('Rewriting on this computer…');
    const res = await rewrite(session, $('tone').value, $('in').value);
    if (!res.ok) {
      setStatus(res.error);
      return;
    }
    $('out').value = res.rewritten;
    for (const c of res.changes) {
      const li = document.createElement('li');
      li.textContent = c;
      $('changes').append(li);
    }
    setStatus('Done. Nothing left this computer.');
  } catch (err) {
    setStatus(`Chrome reported an error: ${err.message}`);
  } finally {
    $('go').disabled = false;
  }
}

$('go').addEventListener('click', onRewrite);
$('lang').addEventListener('change', () => {
  session?.destroy?.();
  session = null;
  init();
});
$('copy').addEventListener('click', () => navigator.clipboard.writeText($('out').value));
init();
