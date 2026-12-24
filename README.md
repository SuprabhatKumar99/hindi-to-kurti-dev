# HindiType 2.0 Beta • Offline Hindi office MVP
[Using Hindi and English suggestions](RELEASE.md)

[PDF, Word and image import guide](IMPORT.md)


[Deploy to GitHub Pages](DEPLOYMENT.md) · [Asset licences](DICTIONARY-LICENSING.md) · [Verification](RELEASE.md)

## Run locally

Use Node 24 and a current browser. In the folder containing package.json, run the following.

```sh
npm ci
npm run build
npm run preview
```

Open the localhost link. Do not open index.html as a file. For development use npm run dev. Offline installation is enabled in production builds. The first visit needs all assets including the OCR engine and fonts. Install through the browser when offered.

## Main workflows

- The root and #/welcome show a bilingual landing page. Its demo is temporary. Quick typing opens at #/ and Writer at #/studio. Type Roman Hindi and press Space. Use arrows, Tab, Esc and the suggestion buttons. Direct Unicode and Kruti Dev use the same prediction model. The three source buffers and document title recover after reload. Use Open in Hindi Writer and insert the incoming text.
- Home has a tutorial, recent documents, full-text search, links to OCR, templates and number tools, storage controls and backup. The header language switch changes navigation, the dashboard and common Writer actions. Some technical controls remain in English.
- Hindi Writer handles formatted documents. Type hum hai kon? to get हम हैं कौन? Choose English for literal English content. Ctrl+/ toggles modes. The last pending Roman word is committed before saving or exporting in Hindi mode. Esc keeps the current spelling. Verify the preview, particularly when mixing languages.
- Save updates the current document. Save copy creates a separate document. Save as prompts for a new name. Ctrl+S saves, Ctrl+Shift+S saves as, Ctrl+O opens the document selector, Ctrl+N starts a new draft, Ctrl+P prints. Some browsers reserve shortcuts. Use Tools to restore an earlier saved version, then Save to commit. Up to five prior versions are retained.
- Page layout includes A4 margins, selection styling, editable tables and local images. Open Office for a paginated A4 proof. Use Print / PDF for native browser pagination and selectable text. PDF downloads rendered pages as images. Word downloads a DOCX. Font substitution, wide tables, oversized images and pagination may vary. Check the final file before submitting official documents.
- Tools includes 19 editable example templates, three bundled Hindi fonts, find and replace within formatting runs, digits, rupees, shortcuts and image OCR. Use clear printed images and review errors. Examples include /sv, /kr, /dh, /av, /ref and /date followed by Space.
- My Documents handles saved copies, trash and backups. Open rich text in Writer for editing. Restore JSON backups as new copies, including draft snapshots. Importing a full backup replaces included typing preferences. Keep exported files private. Backup and import limits are 100 MB and 10,000 documents plus drafts combined. Settings allows pausing usage learning and clearing usage.
- Unsaved working copies use localStorage. Saved documents and versions use IndexedDB. Large documents or many images can exceed draft storage. Use Save and keep external backups. The app does not synchronize between devices or tabs. If a revision conflict appears, use Save copy.

## Development checks

```sh
npm run lint
npm test
npx playwright install chromium
npm run build
npm run verify:pages
```

The Pages check starts a temporary static server. The other scripts ending in -smoke.mjs expect the dist folder served on 127.0.0.1 port 4382. CHROME can point to a local Chromium executable. Python 3 is needed only to rebuild language assets with python scripts/train.py.
