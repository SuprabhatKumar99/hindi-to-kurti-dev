import { it, expect } from 'vitest';
import { candidates, transliterate } from '../engine';
it('keeps the intended vowel and common office honorifics', () => {
  expect(transliterate('sewa me shriman parwal wala kala kaalaa kal')).toBe(
    'सेवा में श्रीमान परवल वाला काला काला कल',
  );
  expect(transliterate('lalit kala, kala rang')).toBe('ललित कला, काला रंग');
  expect(transliterate('kalaa')).toBe('कला');
  expect(
    candidates('kala')
      .slice(0, 3)
      .map((c) => c.text),
  ).toEqual(['काला', 'कला', 'कल']);
});
it('respects explicit choices and keeps contact details literal', () => {
  expect(transliterate('kala [[kala]] info@example.com', { kala: 'कला' })).toBe(
    'कला kala info@example.com',
  );
  expect(transliterate('sewa main shreeman')).toBe('सेवा में श्रीमान');
});
