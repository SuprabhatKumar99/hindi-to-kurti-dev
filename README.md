# HindiType • Phase 9

An offline-capable local Hindi typing workspace. Start with Node 22 or 24 and npm. Open a terminal in this folder.

```sh
npm ci
npm run dev
```

Open the local address Vite prints. For the offline version use npm run build followed by npm run preview. The ready-built dist folder can also be served with python -m http.server 8080 --directory dist on localhost. Opening index.html directly from disk will prevent worker and service worker operation. Allow the first online load to finish before going offline.

**Noncommercial corpus included.** Read DICTIONARY-LICENSING.md before deploying or sharing. The older numbered reports and original guidance describe previous releases.

## Try it

- English to Hindi accepts Roman input. Type namaste and press Space. Use double square brackets to protect English.
- Unicode Hindi accepts direct Hindi input. Type विश्वविद्या and press Tab to accept the highlighted suggestion. The pale inline text appears at the end of the source and stays outside document content until accepted. For replacements it shows an arrow and the proposed word. In the middle of a document, use the suggestion buttons.
- Kruti Dev 010 accepts encoded input. Type Hkkj and select भारत to insert Hkkjr. Import your licensed Kruti Dev 010 font for the rendered preview. The encoder can interpret punctuation ambiguously. A final question mark is treated as punctuation.
- Use up/down arrows to select, Escape to dismiss and Tab to accept. Open Intelligent typing settings below the source to control predictions, ghost text and learning. Add, edit or delete Hindi phrases of at least two words. Try सादर धन्यवाद मित्र and enter सादर followed by a space.
- Export preferences for a portable JSON profile. Import replaces local typing settings, phrases, learned usage, personal spelling and transliteration mappings. Reset learned usage clears frequency history only. Disable learning to stop new learning. Saved mappings remain available.
- My documents → Backup all saved documents includes that profile. Import creates document copies and restores included preferences. Older version 1 backups remain readable. Backups contain private text in plain JSON. Keep them secure. Storage is local to the browser and origin. Full imports are not transactional across browser stores.

## Rebuild and verify

The production app reads public/words.txt and public/grams.json through a module worker. Both are precached for offline use. The worker ranks exact transliterations, prefix matches, contextual counts, curated and personal phrases, and decaying usage. Initial suggestions use the small built-in vocabulary while the worker loads. The original spelling review uses its own smaller correction list.

Run python scripts/train.py from this folder with Python 3.10+ to regenerate assets. Input is one UTF-8 sentence per line. Only training text contributes to counts. The expander handles the supplied single-character flags, strip and add instructions, conditions, cross-products and a second suffix level. It is specific to this dictionary and does not implement every Hunspell directive.

Run npm test, npm run lint and npm run build. See verification/phase9 for recorded results. For browser checks run npx playwright install chromium, serve dist at http://127.0.0.1:4382 using python -m http.server 4382 --directory dist and run node scripts/browser-smoke.mjs from a second terminal. The CHROME environment variable optionally specifies a Chromium executable. The separate Playwright suite uses npm run test:e2e with its configured browsers installed.
