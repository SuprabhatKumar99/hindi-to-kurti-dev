import { describe, it, expect } from 'vitest';
import { rankUsage } from './preferences';
import { suggestCorrections } from '../spellcheck/engine';
describe('language follow-up', () => {
  it('decays older preferences', () => {
    expect(
      rankUsage('सेवा', { सेवा: { count: 4, last: 0 } }, 2592000000),
    ).toBeLessThan(
      rankUsage('सेवा', { सेवा: { count: 4, last: 2592000000 } }, 2592000000),
    );
  });
  it('finds a matra correction through the deletion index', () => {
    expect(suggestCorrections('विद्यालाय').map((x) => x.word)).toContain(
      'विद्यालय',
    );
  });
});
