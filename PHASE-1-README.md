# HindiType — Phase 1
Local-first Hindi typing workspace prototype. No backend or API.

## Start
Use Node.js 22 and npm 10 or newer.

```sh
npm install
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```
Commit the generated package-lock.json after installation. Subsequent installations should use npm ci. Dependency versions are pinned but have not been resolved in the delivery environment.

## Scope
Three independent source buffers, session-only editing, undo/redo, copy, clear, font sizing, adjustable panel proportions, full-screen workspace, persistent theme and navigation. Sample outputs appear only for the exact demonstration source. Direct Unicode or legacy input is displayed without conversion. Install a legitimately obtained Kruti Dev 010 font locally for the legacy preview; otherwise the preview explicitly shows a Unicode reference when available. Clipboard requires a secure context such as localhost. Word export, conversion, practice and document storage are deferred. Reloading loses drafts. Character count measures Unicode code points, not grapheme clusters.

## Architecture
Feature-based workspace, shared editor and UI components, history hook, sample fixtures and typed future service contracts in src/types. Empty feature directories are reserved for later implementation. Hash routing supports static hosting. Responsive CSS stacks panels on narrow screens. No font files are distributed.

## Phase 2 provisional integration
Run npm install, npm run lint, npm run typecheck, npm test, npm run build and npm run bench. See PHASE-2-REPORT.md and MAPPING-SOURCES.md. Select Unicode or Kruti mode for live conversion. Reverse input treats unmarked text as legacy; wrap literal English in [[...]]. Import a legally obtained Kruti Dev 010 font for preview. No font is bundled. Do not apply Kruti Dev to mixed English runs in Word. Phase 2 is not yet acceptance-tested.

## Phase 3 (provisional)
Type Roman Hindi in the phonetic editor; Space commits, Enter selects, arrows navigate, Escape dismisses. Use English toggle for literal typing, or [[literal text]] for protected preview spans. Settings contains personal dictionary JSON import/export. See PHASE-3-REPORT.md for evaluation and verification blockers. No external transliteration service is used.

## Phase 4
Keyboard Reference and Typing Practice are now available. Import a legally obtained Kruti Dev 010 font for glyph display. Reverse lookup depends on the unverified Phase 2 adapter. See PHASE-4-REPORT.md for limitations and test status.

## Phase 5 (provisional)
Use My Documents to create, edit, save, import and export local documents. Workspace can save a Unicode snapshot. Browser storage can be cleared; back up regularly. Install dependencies and run lint, typecheck, test and build before use. See PHASE-5-REPORT.md for incomplete features and verification blockers. Kruti Dev exports require the recipient to install the font; no font is bundled.

## Phase 6 provisional release
See PHASE-6-REPORT.md, USER_GUIDE.md, DEPLOYMENT.md, PRIVACY.md, TEST_REPORT.md and KNOWN_LIMITATIONS.md. Generate and commit a real npm lockfile before CI. Production build and browser acceptance remain blocked. No public deployment performed.

## Phase 7 preview
See [PHASE-7-REPORT.md](PHASE-7-REPORT.md) for scope and blockers. Suggestions are default; automatic mode is limited to curated pairs in direct Unicode input. Review suggestions before official use.

### GitHub Pages
Generate and commit a lockfile (`npm install --package-lock-only`), then run `npm ci` and the verification scripts. Push to GitHub. Under Settings → Pages choose GitHub Actions; under Settings → Secrets and variables → Actions → Variables set `ENABLE_PAGES_DEPLOY` to `true`. Run the existing workflow manually. Deployment occurs only after verification succeeds. A public repository can use free Pages; locally stored documents are not uploaded. The application itself is publicly accessible on public Pages.

Phase 7 follow-up: personal spelling words are included in complete JSON backups; review is available in saved documents. Highlighting and phonetic autocorrection are experimental pending browser verification. See PHASE-7-REPORT.md and DICTIONARY-LICENSING.md.

## Phase 8 experimental additions
Roman prefix completions and curated next-word/phrase suggestions in the phonetic editor. Tab accepts the active composition candidate. See PHASE-8-REPORT.md for limitations and failed verification.
