# Private Rewriter

A one-page web app that rewrites your text (more polite, shorter, clearer, more formal or friendlier) using the AI model **built into desktop Chrome**: Gemini Nano, called through Chrome's **Prompt API**.

- No API key, no server, no sign-up, no monthly bill.
- Your text stays on your computer. Google's docs say: "No data is sent to Google or any third party when using the model."
- About 300 lines of plain HTML and JavaScript. MIT licence.

## Why this works now

Chrome's Prompt API reached the web (not only extensions) in **Chrome 148**, stable since 5 May 2026. Before that, web pages could only use it in an origin trial. Any web page can now ask the browser's own on-device model for text, and can force the answer into a JSON shape with `responseConstraint`.

## Cost (as of 23 Dec 2026)

| Piece | Cost |
|---|---|
| Gemini Nano in desktop Chrome (Prompt API) | ₹0 — runs on your own computer |
| Hosting: open the file locally, or any static host such as GitHub Pages on a public repo | ₹0 |
| **Total** | **₹0 a month** |

For comparison, a paid AI writing tool such as Grammarly Pro lists $30 a month on a monthly plan, or $144 a year (about $12 a month) on an annual plan (Grammarly support page, read 23 Dec 2026). Grammarly does far more (it works in every app, checks grammar as you type, has a style guide); this project only does one job, privately. Prices change — check the official page before you pay.

## Requirements (from Google's docs, read 23 Dec 2026)

- **Desktop Chrome 148 or newer** on Windows 10/11, macOS 13+, Linux, or ChromeOS on Chromebook Plus. **Not** on Android or iOS yet.
- **At least 22 GB free disk** on the drive with your Chrome profile (the model itself is much smaller; Chrome removes it if free space drops below 10 GB).
- A GPU with **more than 4 GB VRAM**, or **16 GB RAM and 4 CPU cores**.
- An unmetered connection (Wi-Fi) for the **one-time model download**. After that it works offline.
- Languages: English, Spanish, Japanese, German and French. **No Hindi or other Indian languages yet.**
- From Chrome 160, Chrome removes built-in models that have not been used for 45 days (they download again when needed).

## Run it

```bash
git clone https://github.com/vijay8090/private-rewriter
cd private-rewriter
python3 -m http.server 8000
```

Open `http://localhost:8000` in desktop Chrome, paste text, pick a tone, click **Rewrite**. The first click downloads the model once (the page shows progress).

ES modules do not load from `file://`, so use a local server as above, or publish your own copy as a static site.

## How it works

1. `LanguageModel.availability()` tells the page whether the device can run the model (`unavailable`, `downloadable`, `downloading`, `available`).
2. On your click, `LanguageModel.create()` starts a session with a system prompt (Chrome needs a click before the first download).
3. `session.prompt()` sends the text with a JSON Schema in `responseConstraint`, so the model returns `{ "rewritten": "...", "changes": ["..."] }`.
4. Each rewrite runs on a clone of the session, so earlier rewrites do not leak into later ones.

Files: `index.html` (page), `src/core.js` (pure logic), `src/rewriter.js` (Prompt API calls), `src/app.js` (page wiring), `tests/`.

## How far this was tested (honest)

- `npm test` runs 13 automated tests in Node (no browser, no keys): input checks, prompt building, JSON parsing, availability messages, and the Prompt API calls against a **fake** `LanguageModel`.
- The page was loaded in headless Chromium with a fake model: the button, status messages and output wiring work.
- **Not tested with the real Gemini Nano model.** Plain Chromium has no on-device model (it only echoes the input), and the sandbox it was built in cannot download Chrome's model. Treat output quality as untested until you try it in your own desktop Chrome.

## Limits and trade-offs

- Gemini Nano is a small model. Expect good short rewrites, not the polish of a large cloud model. Always read the result before you send it — check names, numbers and dates.
- Desktop only, needs a strong machine, a big one-time download, and five languages.
- The Prompt API is not available in Web Workers or cross-origin iframes unless the host page allows it.

## Sources (read 23 Dec 2026)

- Chrome 148 release notes — https://developer.chrome.com/release-notes/148
- Built-in AI APIs status table (last updated 2 Dec 2026) — https://developer.chrome.com/docs/ai/built-in-apis
- Get started with built-in AI, hardware requirements (last updated 2 Dec 2026) — https://developer.chrome.com/docs/ai/get-started
- The Prompt API (last updated 21 Oct 2026) — https://developer.chrome.com/docs/ai/prompt-api
- Grammarly Pro price — https://support.grammarly.com/hc/en-us/articles/115000090011

## Licence

MIT © 2026 Vijay Anbu. Gemini Nano and Chrome are Google's; using them is subject to Google's terms.
