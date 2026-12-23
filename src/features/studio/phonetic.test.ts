import { it, expect } from 'vitest';
import { optionsFor, pasteHindi } from './phonetic';
it('offers phonetic alternatives and subject agreement', () => {
  expect(optionsFor('kon', 'हम हैं kon')[0]).toBe('कौन');
  expect(optionsFor('hai', 'हम hai')[0]).toBe('हैं');
  expect(optionsFor('hai', 'भारत hai')[0]).toBe('है');
});
it('keeps protected spans and contact details on paste', () => {
  expect(pasteHindi('hum hai kon? [[Hello team]] a@example.com')).toBe(
    'हम हैं कौन? Hello team a@example.com',
  );
});
