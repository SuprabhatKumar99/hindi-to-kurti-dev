# Phase 9 verification

The ZIP includes a production build and reproducible inputs. See README.md for instructions and DICTIONARY-LICENSING.md for redistribution terms.

| Resource | Count |
|---|---:|
| Hindi Hunspell roots | 207,694 |
| Distinct words after expansion including roots | 371,134 |
| Hindi HDTB training sentences | 13,306 |
| Distinct unigrams | 15,464 |
| Distinct bigrams | 96,909 |
| Distinct trigrams | 163,557 |

## Ranking evaluation

The benchmark takes the first eligible three-token window from each of 1,684 held-out Hindi news sentences. It uses the first two words for context. The completion task also supplies the first two Unicode code points of the third word and excludes targets no longer than the prefix. Tests use default settings and empty personal history. See scripts/accuracy.test.js.

| Task | Cases | Top 1 | Top 5 | Median | p95 |
|---|---:|---:|---:|---:|---:|
| Next word | 1,683 | 25.49% | 41.53% | 0.19 ms | 4.86 ms |
| Prefix completion | 1,123 | 51.56% | 73.73% | 1.58 ms | 8.72 ms |

Times measure in-memory ranking on this Node test host. They exclude asset loading, message transfer and rendering. Results do not estimate accuracy for Roman spelling variants, encoded Kruti Dev or other writing domains. The two raw assets total about 17 MB before HTTP compression. The main app bundle exceeds Vite's 500 kB warning threshold.

## Verification

TypeScript, production build, lint and 64 Vitest tests passed. A separate Chromium smoke run verified phonetic commit, end-of-text ghost with Tab, custom phrase acceptance, profile export/import, legacy insertion, document backup profile restoration and offline completion. See verification/phase9. The full multi-browser Playwright runner did not finish in this environment. Firefox, mobile IMEs and visual alignment with user-supplied fonts remain unverified.
