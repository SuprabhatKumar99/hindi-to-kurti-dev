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
