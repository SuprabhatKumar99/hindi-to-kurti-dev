# HindiType 1.4 • Offline office import

See [IMPORT.md](IMPORT.md) for instructions. This version adds PDF text extraction and scanned-page OCR, DOCX body import, font selection and a transport office reply template. The static bundle is about 29 MB. Both CI jobs use Ubuntu 24.04. Enable Pages with GitHub Actions in the repository.

Offline Chromium recovered 1,051 characters from a one-page private test scan. The printed heading and recipient were recognizable, but the handwritten reference and date were unreliable. Character count is not an accuracy score. The source PDF and its recognized contents are excluded. The synthetic mixed-script Word test checks that a Latin registration code and Hindi survive a Kruti Dev 010 DOCX export and reimport. Actual Word rendering depends on installed fonts. See verification/v14 for checks.

# HindiType 1.3 • Product review and release notes

This beta is prepared for GitHub Pages. No remote repository has been modified. The production build is static, uses relative URLs and hash routes, and caches application assets under its service worker scope. The initial unpacked deployment is about 28 MB. Vite reports a main JavaScript chunk above its 500 kB recommendation.

## What changed since 1.2

The main URL opens a responsive English and Hindi landing page. Try namaste, copy नमस्ते, then choose Quick typing for short text or Hindi Writer for a formatted letter. The preview is temporary and leaves existing drafts alone. Bookmark #/ for typing or #/studio for Writer. The page includes offline setup, links to tools, and a summary of limitations.

The core product remains a local Hindi writing assistant with Roman input, Unicode and Kruti Dev tools, predictions, personal phrases, rule-based corrections, templates, OCR, saved revisions and document export. It runs without an application server.

## Bugs fixed and how to check them

- In 1.2, editing a single workspace could include other untouched example buffers in a backup. Edit one buffer, download a backup and confirm only one workspace draft. Older backups may still contain examples.
- In Writer, type mera bharat without a trailing space, press Home and save. The last word could stay in Roman script in 1.2. Expect मेरा भारत now. Use English mode for literal English.
- During landing page testing, the Quick typing link could change the URL without opening the workspace. The app now tracks the change from a bare address to #/. The offline indicator also waits for service worker control.

## Checks

- TypeScript, ESLint and the production build passed. All 70 Vitest tests passed.
- The landing page was checked at widths of 320, 390, 768 and 1366 pixels, including offline reload, transliteration and language switching. A Chromium smoke test served the built files from /HindiType/, loaded once, switched offline and checked recovery of the workspace and title, final word conversion, Ctrl+S revision updates, image and table entry, Word and PDF download, backup/restore, full-text search and reopening rich formatting. Viewports tested were 320, 390, 768 and 1280 CSS pixels. The additional typing check included 1024, 1150 and 1440 pixels.
- Separate production checks covered language switching, paste, OCR on a printed Hindi fixture, templates, learned settings, ghost text and tab acceptance. Logs are under verification/v13.
- The new Tatoeba training split has 14,878 sentences. Evaluation uses the first valid three-token window per eligible held-out sentence. The intended next word appeared among five suggestions in 471 of 1,298 cases (36.29%). With the first two code points supplied, completion succeeded in 771 of 939 cases (82.11%). The two tasks have different denominators because completion excludes short targets. These are new baselines on a different dataset. No claim of improvement over prior scores is implied.

## Remaining validation

Run the workflow on your own GitHub repository and verify its actual Pages URL. Chromium viewport emulation does not cover physical phone keyboards, Safari, Firefox or assistive technology. Have real users try the test plan in PILOT.md. The interface includes Hindi navigation and core Writer actions, with some English-only controls. PDF download renders images. Print to PDF supports text-searchable output in compatible browsers. The preview is a continuous A4-width editor, not an exact print pagination engine.

Backups contain plain text and embedded images. Restore writes documents in one IndexedDB transaction, then restores preferences in separate browser stores. A quota or permissions error can interrupt the latter stage. Do not clear originals until restored copies have been checked. Documents under different hostnames and ports have separate browser storage. There is no cloud backup.

## Recommended next steps

1. **Before inviting users**, back up existing work, deploy the extracted source with the included workflow and run DEPLOYMENT.md on the live URL. Test offline reopening after closing all tabs. Verify a restored document and its formatting before moving real work.
2. **Pilot with 10–15 Hindi writers** using PILOT.md. Include Android keyboards, iOS, keyboard-only and screen-reader users. Record failed tasks, time to first saved letter and corrections per paragraph. Treat lost text or broken restore as a release blocker.
3. **Prioritize reliable recovery.** Add a restore preview, report partial imports and test full storage, large images and interrupted updates. Backups are unencrypted. Keep them private.
4. **Improve suggestion quality.** Test names, regional spellings, mixed English and office letters separately. Compare new licensed training data against the same held-out benchmark. Rule checks miss context and OCR can misread matras and digits. Proofread names, dates and amounts.
5. **Improve export and startup.** Test searchable PDF and page breaks against printed A4 letters. Measure first load on mobile data before splitting OCR into an optional offline download. Keep a clear readiness indicator for each offline feature.

Recommendation: use 1.3 for a small pilot. Live hosting, broad device compatibility and dependable recovery under storage pressure still need evidence.
