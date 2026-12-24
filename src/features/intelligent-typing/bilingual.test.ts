import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { rank, type Query } from './rank';
import { defaults } from './preferences';
const en = readFileSync('public/english.txt', 'utf8'),
  hi = readFileSync('public/words.txt', 'utf8').split('\n'),
  roman = readFileSync('public/roman.txt', 'utf8');
const q: Query = {
  prefix: 'Appli',
  english: true,
  context: '',
  config: defaults,
  personal: {},
  usage: {},
  spelling: [],
  custom: [],
  exact: [],
};
it('completes English with capitalization and dictionary entries', () => {
  expect(rank([], {}, q, en)[0]).toBe('Application');
  expect(rank([], {}, { ...q, prefix: 'astronom' }, en)).toContain('astronomy');
  expect(
    rank(
      [],
      {},
      { ...q, prefix: 'NASA', config: { ...defaults, autocomplete: false } },
      en,
    ),
  ).toEqual([]);
});
it('suggests the next word by language', () => {
  expect(rank([], {}, { ...q, prefix: '', context: 'Thank ' }, en)[0]).toBe(
    'you',
  );
  expect(
    rank([], {}, { ...q, english: false, prefix: '', context: 'सेवा ' })[0],
  ).toBe('में');
});
it('finds native and Roman Hindi prefixes in the full lexicon', () => {
  for (const prefix of ['पुस्तकाल', 'pustakal'])
    expect(rank(hi, {}, { ...q, english: false, prefix }, en, roman)).toContain(
      'पुस्तकालय',
    );
});
