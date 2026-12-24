import { it, expect } from 'vitest';
import { transliterate } from '../engine';
it('accepts everyday spelling without losing longer spellings', () => {
  expect(transliterate('Bhagalpur bhaagalapur sewa sewaa seva')).toBe(
    'भागलपुर भागलपुर सेवा सेवा सेवा',
  );
  expect(transliterate('bhagalpru, pariwahan karyalay')).toBe(
    'भागलपुर, परिवहन कार्यालय',
  );
});
it('keeps personal and literal spellings', () => {
  expect(transliterate('sewa [[bhagalpur]]', { sewa: 'सेवाएँ' })).toBe(
    'सेवाएँ bhagalpur',
  );
});
