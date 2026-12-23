import { vocabulary } from '../transliteration/dictionary/words';
import { administrative, normalize } from '../spellcheck/engine';
export const phrases = [
  'सविनय निवेदन है कि',
  'उपरोक्त विषय के संबंध में',
  'आपसे विनम्र अनुरोध है कि',
  'कृपया आवश्यक कार्रवाई करें',
  'आपकी अति कृपा होगी',
  'अतः आपसे अनुरोध है कि',
  'संलग्न दस्तावेज का अवलोकन करें',
  'सेवा में',
  'आपसे अनुरोध है कि',
];
const aliases: [string, string][] = [
  ['pradhan', 'प्रधान'],
  ['pradhanacharya', 'प्रधानाचार्य'],
  ['pradhanmantri', 'प्रधानमंत्री'],
  ['aavedan', 'आवेदन'],
  ['aavedak', 'आवेदक'],
  ['vidya', 'विद्या'],
  ['vidyalaya', 'विद्यालय'],
  ['vidyarthi', 'विद्यार्थी'],
];
const index = new Map<string, Set<string>>();
function add(key: string, word: string) {
  const chars = Array.from(normalize(key));
  for (let i = 1; i <= chars.length; i++) {
    const prefix = chars.slice(0, i).join('');
    let bucket = index.get(prefix);
    if (!bucket) {
      bucket = new Set();
      index.set(prefix, bucket);
    }
    bucket.add(word);
  }
}
for (const [r, h] of [...vocabulary, ...aliases]) {
  add(r, h);
  add(h, h);
}
for (const h of [...administrative, ...phrases.flatMap((p) => p.split(' '))])
  add(h, h);
export function complete(
  prefix: string,
  personal: Record<string, string> = {},
  limit = 5,
): string[] {
  if (!prefix) return [];
  const key = normalize(prefix.toLowerCase());
  const custom = Object.entries(personal)
    .filter(([r, h]) => r.startsWith(key) || h.startsWith(key))
    .map(([, h]) => h);
  return [...new Set([...custom, ...(index.get(key) ?? [])])].slice(0, limit);
}
export function predict(context: string, limit = 5): string[] {
  const tokens = context.trim().split(/\s+/u);
  const result = new Map<string, number>();
  for (const phrase of phrases) {
    const words = phrase.split(' ');
    for (let i = 1; i < words.length; i++)
      for (let n = 1; n <= Math.min(2, i, tokens.length); n++) {
        if (words.slice(i - n, i).join(' ') === tokens.slice(-n).join(' '))
          result.set(words[i], Math.max(n, result.get(words[i]) ?? 0));
      }
  }
  return [...result]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w]) => w);
}
export function phraseComplete(context: string): string[] {
  const tokens = context.trim().split(/\s+/u);
  return phrases
    .flatMap((p) => {
      const words = p.split(' ');
      for (let n = Math.min(tokens.length, words.length - 1); n > 0; n--)
        if (tokens.slice(-n).join(' ') === words.slice(0, n).join(' '))
          return [words.slice(n).join(' ')];
      return [];
    })
    .slice(0, 5);
}
