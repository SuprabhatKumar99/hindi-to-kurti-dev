const consonants: Record<string, string> = {
  kh: 'ख',
  gh: 'घ',
  chh: 'छ',
  ch: 'च',
  jh: 'झ',
  th: 'थ',
  dh: 'ध',
  ph: 'फ',
  bh: 'भ',
  sh: 'श',
  ng: 'ङ',
  ny: 'ञ',
  k: 'क',
  g: 'ग',
  j: 'ज',
  t: 'त',
  d: 'द',
  n: 'न',
  p: 'प',
  b: 'ब',
  m: 'म',
  y: 'य',
  r: 'र',
  l: 'ल',
  v: 'व',
  w: 'व',
  s: 'स',
  h: 'ह',
  f: 'फ़',
  z: 'ज़',
  q: 'क़',
  x: 'क्ष',
};
const vowels: Record<string, [string, string]> = {
  aa: ['आ', 'ा'],
  ai: ['ऐ', 'ै'],
  au: ['औ', 'ौ'],
  ee: ['ई', 'ी'],
  ii: ['ई', 'ी'],
  oo: ['ऊ', 'ू'],
  uu: ['ऊ', 'ू'],
  a: ['अ', ''],
  i: ['इ', 'ि'],
  u: ['उ', 'ु'],
  e: ['ए', 'े'],
  o: ['ओ', 'ो'],
};
const keys = [...Object.keys(consonants), ...Object.keys(vowels)].sort(
  (a, b) => b.length - a.length,
);
export function fallback(word: string): string {
  let out = '',
    pending = false;
  for (let i = 0; i < word.length; ) {
    const key = keys.find((k) => word.startsWith(k, i));
    if (!key) return word;
    i += key.length;
    const v = vowels[key];
    if (v) {
      out += v[pending ? 1 : 0];
      pending = false;
    } else {
      out += (pending ? '्' : '') + consonants[key];
      pending = true;
    }
  }
  return out.normalize('NFC');
}
