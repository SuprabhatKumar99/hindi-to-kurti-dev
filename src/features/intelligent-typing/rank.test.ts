import { it, expect } from 'vitest';
import { rank, type Query } from './rank';
import { defaults, validateProfile } from './preferences';
const q: Query = {
  prefix: '',
  context: 'भारत के',
  exact: [],
  config: defaults,
  personal: {},
  spelling: [],
  custom: [],
  usage: {},
};
it('uses trigram evidence and backs off to bigram', () => {
  const model = { के: { बाद: 10 }, 'भारत के': { लिए: 6 } };
  expect(rank([], model, q)[0]).toBe('लिए');
  expect(rank([], model, { ...q, context: 'इसके के' })[0]).toBe('बाद');
});
it('promotes recent choices and honors learning opt-out', () => {
  const query = {
    ...q,
    prefix: 'न',
    usage: { नयन: { count: 10, last: Date.now() } },
  };
  expect(rank([], {}, query)[0]).toBe('नयन');
  expect(
    rank([], {}, { ...query, config: { ...defaults, learning: false } }),
  ).not.toContain('नयन');
});
it('validates a profile before writing preferences', () => {
  const p = {
    version: 1,
    config: defaults,
    usage: {},
    dictionary: {},
    spelling: [],
    custom: ['सादर धन्यवाद'],
  };
  expect(validateProfile(p).custom).toEqual(p.custom);
  expect(() =>
    validateProfile({ ...p, usage: { भारत: { count: -1, last: 1 } } }),
  ).toThrow();
  expect(() => validateProfile({ ...p, custom: ['<script>'] })).toThrow();
  expect(() =>
    validateProfile({ ...p, config: { ...defaults, limit: 20 } }),
  ).toThrow();
});
