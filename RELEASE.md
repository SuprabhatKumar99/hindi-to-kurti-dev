# HindiType 1.2 • MVP verification

This beta is prepared for GitHub Pages. No remote repository has been modified. The production build is static, uses relative URLs and hash routes, and caches application assets under its service worker scope. The initial unpacked deployment is about 28 MB. Vite reports a main JavaScript chunk above its 500 kB recommendation.

## Checks

- TypeScript, ESLint and the production build passed. All 70 Vitest tests passed.
- A Chromium smoke test served the built files from /HindiType/, loaded once, switched offline and checked recovery of the workspace and title, final word conversion, Ctrl+S revision updates, image and table entry, Word and PDF download, backup/restore, full-text search and reopening rich formatting. Viewports tested were 320, 390, 768 and 1280 CSS pixels. The additional typing check included 1024, 1150 and 1440 pixels.
- Separate production checks covered language switching, paste, OCR on a printed Hindi fixture, templates, learned settings, ghost text and tab acceptance. Logs are under verification/mvp.
- The new Tatoeba training split has 14,878 sentences. Evaluation uses the first valid three-token window per eligible held-out sentence. The intended next word appeared among five suggestions in 471 of 1,298 cases (36.29%). With the first two code points supplied, completion succeeded in 771 of 939 cases (82.11%). The two tasks have different denominators because completion excludes short targets. These are new baselines on a different dataset. No claim of improvement over prior scores is implied.

## Remaining validation

Run the workflow on your own GitHub repository and verify its actual Pages URL. Chromium viewport emulation does not cover physical phone keyboards, Safari, Firefox or assistive technology. Have real users try the test plan in PILOT.md. The interface includes Hindi navigation and core Writer actions, with some English-only controls. PDF download renders images. Print to PDF supports text-searchable output in compatible browsers. The preview is a continuous A4-width editor, not an exact print pagination engine.

Backups contain plain text and embedded images. Restore writes documents in one IndexedDB transaction, then restores preferences in separate browser stores. A quota or permissions error can interrupt the latter stage. Do not clear originals until restored copies have been checked. Documents under different hostnames and ports have separate browser storage. There is no cloud backup.
