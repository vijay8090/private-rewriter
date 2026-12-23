# CLAUDE.md

Private Rewriter: a static web page that rewrites text with Chrome's built-in Prompt API (Gemini Nano). No build step, no dependencies.

- `src/core.js` — pure functions (validation, prompt, schema, parsing). Keep it free of browser APIs.
- `src/rewriter.js` — Prompt API calls; takes the `LanguageModel` object as a parameter so tests can fake it.
- `src/app.js` — DOM wiring only.
- Tests: `npm test` (Node 20+, `node:test`). Add a test for every new function.
- Run locally: `python3 -m http.server 8000`, open in desktop Chrome 148+.
- Never add API keys, analytics or any network call that sends the user's text anywhere.
- Keep the README's requirements and "How far this was tested" section accurate.
