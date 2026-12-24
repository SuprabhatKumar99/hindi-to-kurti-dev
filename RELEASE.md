# HindiType 1.8 · Roman Hindi word formation

Type sewa me shriman parwal wala kala and press Space after each word. Expected output is सेवा में श्रीमान परवल वाला काला. Try kalaa for कला, kal for कल and kaalaa or kala for काला. In a phrase such as lalit kala the intended sense is usually ललित कला. These defaults are choices for ambiguous spellings. Select a different suggestion to teach a preference. To remove an older learned entry, go to Settings → Personal dictionary and delete that entry. Existing preferences take priority and are not cleared by the update.

### Engine

Both editors share ranked word choices. The new lookup uses the Dakshina Hindi training lexicon and a separate Hindi dictionary index with alternate spellings, vowel lengths and omitted vowels. Prefix groups are decompressed locally on demand. No hosted service or key is required. The compiled word indexes add around 6 MB to the initial application download before transfer compression. The workspace no longer saves every Space-key conversion as an explicit personal mapping or restores a stale cursor position after a rapid keystroke.

### Evaluation

Run node_modules/.bin/vite-node scripts/word-evaluation.ts from the repository root. This counts one vote per Hindi test TSV row, exact NFC match, no context or user settings. The separate Hindi dictionary can contain test words. These results do not measure full sentences, all suggestions in the UI, or the OCR system.

| Candidate metric on 4,502 Dakshina Hindi rows | 1.7 | 1.8 |
|---|---:|---:|
| First candidate correct | 546 (12.1%) | 1,541 (34.2%) |
| Within first five candidates | 547 (12.2%) | 2,144 (47.6%) |

Names, regional variants and ambiguous spellings can still be wrong. Review official documents. Use English mode for literal English. Deployment remains static. Save open work and install the updated service worker online before testing offline.
# HindiType 1.7 • Offline bilingual suggestions

Quick typing starts in Hindi phonetic mode. Click Hindi phonetic · toggle to switch to English. In Hindi Writer, choose English from the language buttons. In either editor, Space preserves English as typed. Click a suggestion or press Tab to accept. Escape dismisses suggestions. In Hindi phonetic mode Space still converts the current word. Try typing pustakal and choosing पुस्तकालय, or switch to English and type Appli for Application.

The existing Hindi lexicon contains 371,134 entries including inflected forms. A new 593,782-row Latin spelling index covers 351,677 Hindi entries. It supplements the smaller hand-written dictionary. Roman spellings are approximate and can be ambiguous. For rare names choose a candidate or add a personal mapping. English has 274,932 entries, a priority list of common and office words, and short context rules for sequences like Thank you and Please find attached. The dictionaries provide suggestions, not definitions or translation. English prediction is limited to curated contexts. Review suggestions before using them in official letters.

The updated offline cache needs about 12 MB more uncompressed space. Save work and accept the update while online. Wait for Offline assets ready. Settings control autocomplete, prediction, Tab acceptance and usage learning. See DICTIONARY-LICENSING.md for attribution. Run scripts/bilingual.mjs against a production server at 127.0.0.1:4382 to check both editors in Chromium.

# HindiType 1.6 • Everyday Roman Hindi and Kruti Dev Word export

Type bhagalpur sewa and press Space after each word in Quick typing or Hindi Writer. Both bhaagalapur and sewaa still work. The shared engine also recognizes spelling variants of office words, w/v and repeated vowels. Longer words can match one adjacent letter swap when the resulting dictionary choice is unique. Unknown words still use phonetic conversion. Personal mappings take priority. Use the personal dictionary for uncommon names.

Choose Kruti Dev 010 in Hindi Writer under Page font. The live preview uses an installed font or a licensed font file you select locally. The editor, saved drafts, print and PDF stay Unicode. Word downloads convert Hindi runs to Kruti Dev 010 and preserve Latin text separately. Install Kruti Dev 010 in Word for display. The font is not bundled. The Chromium check verified the DOCX font labels and encoded text, not the appearance in desktop Word.

# HindiType 1.5 • Scan review and Word layout

Choose PDF, Word & Image to Hindi, then read a scan. Use Compare scan and text to edit beside a local preview. The selector lists OCR scans only. Force OCR for PDFs with a misleading text layer. Review checks highlight suspicious lines, invalid DD.MM.YYYY dates and possible letter–digit swaps in common registration numbers. Compare the original before accepting a suggestion. These rules cannot verify valid-looking errors, read arbitrary handwriting or resolve crossed-out text.

Office letter layout is optional. It removes empty lines, joins likely wrapped body lines, centers the first heading and aligns a recognized closing to the right. Remove stray header text before exporting. Leave it unchecked to preserve line breaks. Review pagination in Word with the intended fonts installed.

The private scan still produced a wrong date and vehicle code with increased resolution. Human review corrected them. Both reviewed exports matched the same transcription after decoding. 72 unit tests passed, along with offline scan and Word checks and the Pages subpath smoke test. This is a pilot release.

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
