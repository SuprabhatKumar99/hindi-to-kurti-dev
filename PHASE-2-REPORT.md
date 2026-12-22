# Phase 2 — provisional integration, not accepted
Phase 1 inspected and extended in place. Added upstream adapter, explicit reverse literal markers, mixed preview runs, font import, live workspace integration, converter navigation and tests. English phonetic remains deferred.

## Blockers
npm and GitHub raw hosts fail DNS. Package version/API, complete mapping accuracy, tests, lint, typecheck, production build and font rendering cannot be certified. No lockfile. Independent fixtures cover only a subset; remaining requested words have round-trip tests, not independently verified encodings. Upstream unknown report shape requires verification. Forward punctuation and digits in plain runs are preserved, not fully mapped; reverse ambiguity remains. Mixed raw clipboard output loses run metadata. Do not advance to Phase 3 until these issues are resolved.

## Benchmark
Not measured: dependency unavailable. Run `npm run bench` after installation. No timing claims.
