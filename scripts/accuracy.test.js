// @vitest-environment node
import { readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import { rank } from '../src/features/intelligent-typing/rank';
import { defaults } from '../src/features/intelligent-typing/preferences';
test('held-out next words and prefix completions', () => {
  const read = (p) => readFileSync(p, 'utf8');
  const words = read('public/words.txt').split('\n'),
    model = JSON.parse(read('public/grams.json'));
  const samples = [];
  for (const sentence of read('data/test.txt').normalize().split('\n')) {
    const tokens = sentence.split(/\s+/);
    for (let i = 2; i < tokens.length; i++)
      if (tokens.slice(i - 2, i + 1).every((t) => /^[ऀ-ॣॱ-ॿ]+$/u.test(t))) {
        samples.push([tokens.slice(i - 2, i).join(' '), tokens[i]]);
        break;
      }
  }
  for (const prefixMode of [false, true]) {
    let hits = 0,
      first = 0;
    const times = [];
    for (const [context, target] of samples) {
      if (prefixMode && target.length <= 2) continue;
      const start = performance.now();
      const result = rank(words, model, {
        prefix: prefixMode ? target.slice(0, 2) : '',
        context,
        config: defaults,
        usage: {},
        personal: {},
        spelling: [],
        custom: [],
        exact: [],
      });
      times.push(performance.now() - start);
      if (result.includes(target)) hits++;
      if (result[0] === target) first++;
    }
    times.sort((a, b) => a - b);
    const n = times.length;
    console.log(
      JSON.stringify({
        prefixMode,
        n,
        first,
        hits,
        top1: first / n,
        top5: hits / n,
        p50ms: times[Math.floor(n * 0.5)],
        p95ms: times[Math.floor(n * 0.95)],
      }),
    );
    expect(n).toBeGreaterThan(500);
    expect(hits).toBeGreaterThan(0);
  }
}, 60000);
