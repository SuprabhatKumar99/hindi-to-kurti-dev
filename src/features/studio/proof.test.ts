import { it, expect } from 'vitest';
import { checks, letterLines } from './proof';
it('flags impossible dates and ambiguous vehicle codes', () => {
  expect(checks('29.02.2024 XY10A1234')).toEqual([]);
  expect(checks('29.02.2025 XYIOA1234').map((x) => x.fix)).toEqual([
    undefined,
    'XY10A1234',
  ]);
});
it('keeps the closing separate', () => {
  expect(
    letterLines('heading\n\n' + 'word '.repeat(12) + '\nline।\nविश्वासभाजन,'),
  ).toHaveLength(3);
});
