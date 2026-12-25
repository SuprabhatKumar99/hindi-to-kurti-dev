import { officeWord } from './office';
import { feedback } from '../../intelligent-typing/feedback';
import { settings } from '../../intelligent-typing/preferences';
import { infer, fuzzy, revise } from './smart';
import { forms } from './forms';
import { fallback } from './fallback';
export { fallback };
import { vocabulary } from '../dictionary/words';
export type Preferences = Record<string, string>;
export interface Candidate {
  text: string;
  source: 'personal' | 'dictionary' | 'phonetic' | 'literal';
}
const dictionary = new Map<string, string[]>(
  vocabulary.map(([r, h]) => [r, [h]]),
);
dictionary.set('kal', ['कल', 'काल']);
dictionary.set('main', ['मैं', 'में']);
dictionary.set('ki', ['की', 'कि']);
dictionary.set('hai', ['है', 'हैं']);
const common: Record<string, string> = {
  kendra: 'केंद्र केन्द्र',
  privahan: 'परिवहन',
  adhikary: 'अधिकारी',
  krpya: 'कृपया',
  aaunga: 'आऊँगा',
  raha: 'रहा',
  koi: 'कोई',
  ja: 'जा',
  kala: 'काला कला कल',
  kaala: 'काला कला',
  kaalaa: 'काला कला',
  kalaa: 'कला काला',
  kalakar: 'कलाकार',
  kali: 'काली कलि',
  kale: 'काले',
  sewa: 'सेवा',
  me: 'में मे',
  mein: 'में मैं',
  shri: 'श्री',
  sri: 'श्री',
  shriman: 'श्रीमान श्रीमन्',
  shreeman: 'श्रीमान',
  sriman: 'श्रीमान',
  shrimaan: 'श्रीमान',
  shrimati: 'श्रीमती',
  shreemati: 'श्रीमती',
  parwal: 'परवल',
  parval: 'परवल',
  parbal: 'परवल प्रबल',
  wala: 'वाला',
  vala: 'वाला',
  wali: 'वाली',
  wale: 'वाले',
  safed: 'सफेद सफ़ेद',
  rang: 'रंग',
  lal: 'लाल',
  nila: 'नीला',
  pila: 'पीला',
  hara: 'हरा',
  kapda: 'कपड़ा',
  mera: 'मेरा',
  khana: 'खाना',
  ghar: 'घर',
  likha: 'लिखा',
  mujhe: 'मुझे',
  hame: 'हमें',
  hume: 'हमें',
  he: 'है हे',
  hu: 'हूँ',
  hun: 'हूँ',
  hoon: 'हूँ',
  aana: 'आना',
  liye: 'लिए',
  liyee: 'लिए',
  chahata: 'चाहता',
  chahta: 'चाहता',
  chahti: 'चाहती',
  sarkari: 'सरकारी',
  karyalay: 'कार्यालय',
  parivahan: 'परिवहन',
  vahan: 'वाहन',
  parivan: 'परिवहन',
  jila: 'जिला ज़िला',
  adhikari: 'अधिकारी',
  apko: 'आपको',
  aapko: 'आपको',
  bahot: 'बहुत',
  bohot: 'बहुत',
  bhot: 'बहुत',
  kripya: 'कृपया',
  kirpya: 'कृपया',
  krapya: 'कृपया',
  kripaya: 'कृपया',
  kaha: 'कहा कहाँ',
  kahan: 'कहाँ',
  kya: 'क्या',
  naam: 'नाम',
  nam: 'नाम',
  pani: 'पानी',
  pata: 'पता',
  baat: 'बात',
  bat: 'बात बत',
  ka: 'का',
  ko: 'को',
  se: 'से',
  aur: 'और',
  ne: 'ने',
  pr: 'पर',
  par: 'पर',
  ki: 'की कि',
  sath: 'साथ',
  nhi: 'नहीं',
  nahi: 'नहीं',
  hai: 'है हैं',
  h: 'है ह',
  ha: 'हाँ हा',
  tha: 'था',
  thi: 'थी',
  the: 'थे',
  us: 'उस',
  is: 'इस',
  ye: 'ये यह',
  ek: 'एक',
  haii: 'है',
  kar: 'कर',
  aap: 'आप',
  ap: 'आप',
  kaam: 'काम',
  kam: 'कम काम',
  vibhag: 'विभाग',
  shiksha: 'शिक्षा',
  chitra: 'चित्र',
  sangeet: 'संगीत',
  lalit: 'ललित',
  nritya: 'नृत्य',
  sundar: 'सुंदर सुन्दर',
};
for (const [k, v] of Object.entries(common)) dictionary.set(k, v.split(' '));
// Everyday Roman spellings often vary in vowel length and w/v.
const relaxedKey = (s: string) =>
  s
    .replace(/w/g, 'v')
    .replace(/a+/g, 'a')
    .replace(/ee|ii/g, 'i')
    .replace(/oo|uu/g, 'u');
const relaxed = new Map<string, Set<string>>();
for (const [key, values] of dictionary) {
  const normal = relaxedKey(key);
  const entries = relaxed.get(normal) ?? new Set<string>();
  for (const v of values) entries.add(v);
  relaxed.set(normal, entries);
}
function matches(key: string) {
  const exact = dictionary.get(key);
  if (exact) return exact;
  if (key.length < 4) return [];
  const hits = relaxed.get(relaxedKey(key));
  if (hits?.size === 1) return [...hits];
  // Accept an adjacent transposition only for longer words with one known target.
  if (key.length >= 7 && key.length <= 25) {
    const alternatives = new Set<string>();
    for (let i = 1; i < key.length; i++) {
      const swapped =
        key.slice(0, i - 1) + key[i] + key[i - 1] + key.slice(i + 1);
      for (const h of relaxed.get(relaxedKey(swapped)) ?? [])
        alternatives.add(h);
    }
    if (alternatives.size === 1) return [...alternatives];
  }
  return [];
}
export function candidates(
  word: string,
  preferences: Preferences = {},
  context = '',
): Candidate[] {
  const key = word.toLowerCase();
  if (!/^[a-z]+$/u.test(key)) return [{ text: word, source: 'literal' }];
  const list: Candidate[] = [];
  const add = (text: string, source: Candidate['source']) => {
    if (text && !list.some((c) => c.text === text)) list.push({ text, source });
  };
  if (Object.hasOwn(preferences, key)) add(preferences[key], 'personal');
  if (
    key === 'kala' &&
    /(?:^|\s)(?:ललित|चित्र|नृत्य|संगीत|लोक|आधुनिक|हस्त|दृश्य|भारतीय)\s+$/u.test(
      context,
    )
  )
    add('कला', 'dictionary');
  if (key === 'hai' && /(?:^|\s)(?:हम|आप|वे)\s+$/u.test(context))
    add('हैं', 'dictionary');
  if (
    ['main', 'mai', 'me', 'mein'].includes(key) &&
    /(?:^|\s)(?:सेवा|कार्यालय|जिले|संबंध|विषय|संदर्भ|विभाग|भारत|घर|स्कूल)\s+$/u.test(
      context,
    )
  )
    add('में', 'dictionary');
  if (key === 'ki' && /(?:कहना|कहा|है|था|बताया)\s+$/u.test(context))
    add('कि', 'dictionary');
  const office = officeWord(key, context);
  if (office) add(office, 'dictionary');
  for (const h of matches(key)) add(h, 'dictionary');
  const found = forms(key, relaxedKey(key));
  const predicted = infer(key);
  const near = list.length ? [] : fuzzy(key);
  if (!found.length && near[0]?.c <= 0.8) add(near[0].h, 'dictionary');
  const scores = new Map<string, number>();
  const weight = (s: string, n: number) =>
    scores.set(s, (scores.get(s) ?? 0) + n);
  found.forEach((w, i) => weight(w, 10 / (1 + i * 0.22)));
  predicted.forEach((w, i) => weight(w, 5 / (1 + i * 0.4)));
  near.forEach(({ h, c }) => weight(h, 6 - 2 * c));
  for (const [h] of [...scores].sort((a, b) => b[1] - a[1]))
    add(
      h,
      found.includes(h) || near.some((x) => x.h === h)
        ? 'dictionary'
        : 'phonetic',
    );

  add(fallback(key), 'phonetic');
  if (
    list.length > 1 &&
    settings().learning &&
    !Object.hasOwn(preferences, key)
  ) {
    const counts = feedback().rejected;
    list.sort(
      (a, b) =>
        Math.floor((counts[key + ':' + a.text] ?? 0) / 2) -
        Math.floor((counts[key + ':' + b.text] ?? 0) / 2),
    );
  }
  add(word, 'literal');
  return list;
}
// Non-whitespace tokens preserve URLs, emails, punctuation and explicit literal spans.
export function transliterate(
  input: string,
  preferences: Preferences = {},
): string {
  let before = '';
  const output = input.replace(/\[\[[\s\S]*?\]\]|\S+/gu, (token) => {
    if (/^[a-z]+[.,!?।]*$/i.test(token)) {
      const next = token.replace(
        /^[a-z]+/i,
        (w) => candidates(w, preferences, before)[0].text,
      );
      before = next + ' ';
      return next;
    }
    before = token + ' ';
    if (token.startsWith('[[') && token.endsWith(']]'))
      return token.slice(2, -2);
    if (/[@/:\\]|www\.|\.[a-z]{2,}$/iu.test(token)) return token;
    return token.replace(
      /[a-z]+/giu,
      (w) => candidates(w, preferences)[0].text,
    );
  });
  if (!/[\[\]@/:]/.test(input) && !Object.hasOwn(preferences, 'kala'))
    return output.replace(
      /(काला?\s+)([ऀ-ॿ]+)/gu,
      (_, prev, next) => revise(prev, next) + next,
    );
  return output;
}
export function compositionAt(text: string, cursor: number) {
  if (text.lastIndexOf('[[', cursor) > text.lastIndexOf(']]', cursor))
    return null;
  const start = text.slice(0, cursor).search(/[a-z]+$/iu);
  if (start < 0) return null;
  const end = cursor + (text.slice(cursor).match(/^[a-z]*/iu)?.[0].length ?? 0);
  const token = text.slice(0, start).match(/\S*$/u)?.[0] ?? '';
  const tail = text.slice(end).match(/^\S*/u)?.[0] ?? '';
  if (/[@/:.\[\]]/u.test(token + tail)) return null;
  return { start, end, word: text.slice(start, end) };
}
