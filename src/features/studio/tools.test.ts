import { expect, it } from 'vitest';
import { amount, hindi, latin, expansion, letters, template } from './tools';
import { autoCorrect, checkSpelling } from '../spellcheck/engine';
import { rank } from '../intelligent-typing/rank';
import { defaults } from '../intelligent-typing/preferences';
it('writes Indian currency and digits', () => {
  expect(amount('१,२५,०००.५०')).toBe(
    'एक लाख पच्चीस हज़ार रुपये और पचास पैसे मात्र',
  );
  expect(amount('0')).toBe('शून्य रुपये मात्र');
  expect(amount('99', false)).toBe('निन्यानवे');
  expect(amount('-2')).toBe('');
  expect(latin(hindi('2027'))).toBe('2027');
});
it('offers templates and shortcuts', () => {
  expect(expansion('पत्र /sv')?.text).toContain('निवेदन');
  expect(expansion('example.com/dh')).toBeUndefined();
  for (const k of Object.keys(letters)) expect(template(k)).toContain(k);
});
it('separates grammar from automatic corrections', () => {
  expect(autoCorrect('परिक्षा की अनुमती').text).toBe('परीक्षा की अनुमति');
  expect(
    checkSpelling('आप कैसे है').issues.some(
      (i) => i.category === 'context' && i.candidates[0].word === 'हैं',
    ),
  ).toBe(true);
});
it('predicts even without corpus coverage and respects opt-out', () => {
  const q = {
    prefix: '',
    context: 'रिजवाना ',
    usage: {},
    personal: {},
    spelling: [],
    custom: [],
    exact: [],
    config: defaults,
  };
  expect(rank([], {}, q)).toHaveLength(5);
  expect(rank([], {}, { ...q, context: 'आप कैसे ' })[0]).toBe('हैं');
  expect(
    rank([], {}, { ...q, config: { ...defaults, prediction: false } }),
  ).toHaveLength(0);
});
