import { it, expect } from 'vitest';
import { mergeBody, blank, validateOffice } from './office';
import { distance, revise } from '../transliteration/engine/smart';
import { transliterate } from '../transliteration/engine';
import { validateFeedback } from '../intelligent-typing/feedback';
import { rank } from '../intelligent-typing/rank';
import { defaults } from '../intelligent-typing/preferences';
it('applies context without changing protected text', () => {
  expect(transliterate('kala kendra')).toBe('कला केंद्र');
  expect(transliterate('kala rang')).toBe('काला रंग');
  expect(transliterate('main ghar ja raha hu')).toBe('मैं घर जा रहा हूँ');
  expect(transliterate('ghar main koi hai')).toBe('घर में कोई है');
  expect(revise('काला ', 'केंद्र')).toBe('कला ');
  expect(distance('sewa', 'seva')).toBeLessThan(1);
  expect(distance('naam', 'nama')).toBeLessThan(1);
});
it('protects new backup fields', () => {
  expect(() => validateOffice({ ...blank, indent: 1000 })).toThrow();
  expect(() =>
    validateFeedback({ shortcuts: { bad: 'something' }, rejected: {} }),
  ).toThrow();
});
it('replaces matching fields literally', () => {
  expect(mergeBody('{{name}} / {{name}}', ['name'], ['$1'])).toBe('$1 / $1');
  expect(() => mergeBody('{{name}}', ['xyz'], ['x'])).toThrow();
});
it('suggests a transport phrase from the context', () => {
  expect(
    rank(
      [],
      {},
      {
        domain: 'Transport',
        prefix: '',
        context: 'जिला ',
        usage: {},
        custom: [],
        exact: [],
        config: defaults,
        personal: {},
        spelling: [],
      },
    ),
  ).toContain('परिवहन पदाधिकारी');
});
