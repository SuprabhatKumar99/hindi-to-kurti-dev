import { expect, it } from 'vitest';
import { transliterate } from '../engine';
import { phraseHint } from '../../intelligent-typing/PhraseHint';
it.each([
  ['upyukt bisay me kahana hai', 'उपयुक्त विषय में कहना है'],
  ['uparyukt wisaay main kehna hai', 'उपर्युक्त विषय में कहना है'],
  ['ukt visay ke sambandh me nivedan hai', 'उक्त विषय के संबंध में निवेदन है'],
  [
    'is sandarbh me suchit kiya jata hai ki',
    'इस संदर्भ में सूचित किया जाता है कि',
  ],
  ['uparyukt visya me kahna hai', 'उपर्युक्त विषय में कहना है'],
  ['uprokt bishay me kahana hai', 'उपरोक्त विषय में कहना है'],
  [
    'savinay nivedan hai ki mujhe chutti chahiye',
    'सविनय निवेदन है कि मुझे छुट्टी चाहिए',
  ],
])('converts %s', (input, out) => expect(transliterate(input)).toBe(out));
it('keeps explicit choices and protected input', () => {
  expect(
    transliterate('bisay [[kahana]] info@bisay.com', { bisay: 'नाम' }),
  ).toBe('नाम kahana info@bisay.com');
  expect(phraseHint('[[उपयुक्त विषय में कहना है', {})).toBeUndefined();
  expect(
    phraseHint('उपयुक्त विषय में कहना hai', { hai: 'हैं' }),
  ).toBeUndefined();
});
it('offers an optional expansion only for the matching suffix', () => {
  expect(phraseHint('महोदय, उपयुक्त विषय  में कहना hai', {})).toEqual({
    source: 'उपयुक्त विषय  में कहना hai',
    options: [
      'उपयुक्त विषय के संबंध में कहना है कि',
      'उपर्युक्त विषय के संबंध में कहना है कि',
    ],
  });
  expect(phraseHint('सविनय निवेदन है ', {})?.options).toEqual([
    'सविनय निवेदन है कि',
  ]);
  expect(
    phraseHint('उपर्युक्त विषय के संबंध में कहना है कि ', {}),
  ).toBeUndefined();
});
