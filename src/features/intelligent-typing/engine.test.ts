import { describe, it, expect } from 'vitest';
import { complete, predict, phraseComplete } from './engine';
describe('curated offline suggestions', () => {
  it('indexes Roman and Unicode prefixes', () => {
    expect(complete('pradha')).toContain('प्रधान');
    expect(complete('आवे')).toContain('आवेदन');
    expect(complete('vidya')).toContain('विद्यालय');
  });
  it('matches curated context', () => {
    expect(predict('सविनय निवेदन')[0]).toBe('है');
    expect(predict('सेवा')[0]).toBe('में');
    expect(phraseComplete('कृपया आवश्यक')).toContain('कार्रवाई करें');
  });
});
