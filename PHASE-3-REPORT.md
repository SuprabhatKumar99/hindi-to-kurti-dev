# Phase 3 — provisional implementation

Original curated dictionary (245 Roman spellings), deterministic dictionary-first ranking, personal override and approximate phonetic fallback. No new external dependency or API. Existing Phase 2 adapter remains unverified. No external library evaluation completed; strict Sanskrit schemes are not assumed to handle informal Hindi.

Standalone TypeScript engine and repository compiled with globally installed tsc. Evaluation: 245/245 top candidate and coverage on dictionary entries, 30/30 authored sentence fixtures. This is an in-sample smoke test, not an independent accuracy estimate; sentences reuse dictionary words. No held-out benchmark or frequency corpus. Fallback is approximate and may mishandle schwa, nasalization, retroflexion and conjuncts. Candidate ranking is preference then curated order, not corpus frequency.

UI includes composition suggestions, selection, paste, English toggle, dictionary management, derived previews. The sample now starts as committed Hindi. Personal and learned entries share storage and reset together. JSON import/export uses editable text, not file picker. Browser accessibility, cursor edge cases, undo/redo and all UI regressions remain unverified. No claim of production readiness.

npm install timed out; lint and Vitest executables unavailable; full typecheck and build fail due to missing dependencies. Lockfile not generated. Phase 2 conversion accuracy and actual font rendering remain outstanding. No later phases implemented.

Reproduce standalone evaluation from repository root:

```
tsc --target ES2022 --module commonjs --strict --outDir /tmp/hindi-engine src/features/transliteration/engine/index.ts src/features/transliteration/dictionary/repository.ts
node scripts/evaluate-phonetic.cjs /tmp/hindi-engine/engine/index.js /tmp/hindi-engine/dictionary/words.js
```
