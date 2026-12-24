import model from '../dictionary/model.json?raw';
import { vocabulary } from '../dictionary/words';
import { enabledModel } from '../../intelligent-typing/domains';
let table: Record<string, string[]> | undefined;
export function infer(key: string) {
  if (!enabledModel() || key.length < 3 || key.length > 28) return [];
  const data = (table ??= JSON.parse(model));
  const padded = '^^' + key + '$$';
  let beam = [''];
  for (let i = 0; i < key.length; i++) {
    let entries: string[] = [];
    for (const [l, r] of [
      [2, 2],
      [1, 2],
      [2, 1],
      [1, 1],
      [0, 1],
      [1, 0],
      [0, 0],
    ]) {
      const part = data[l + padded.slice(i + 2 - l, i + 3 + r)];
      if (part) {
        entries = part;
        break;
      }
    }
    if (!entries.length) return [];
    beam = entries
      .flatMap((ch) => beam.map((w) => w + ch))
      .filter((w) => !/(^[ाि-्]|््|[ाि-ौ][ाि-ौ])/u.test(w))
      .slice(0, 6);
  }
  return beam.filter((w) => w.length > 1 && !w.endsWith('्'));
}
const vowels = 'aeiou';
export function distance(a: string, b: string) {
  const d = Array.from(
    { length: a.length + 1 },
    () => new Float32Array(b.length + 1),
  );
  const cost = (s: string) => (vowels.includes(s) ? 0.54 : 1);
  for (let i = 1; i <= a.length; i++) d[i][0] = d[i - 1][0] + cost(a[i - 1]);
  for (let j = 1; j <= b.length; j++) d[0][j] = d[0][j - 1] + cost(b[j - 1]);
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const x = a[i - 1],
        y = b[j - 1],
        sub =
          x === y
            ? 0
            : ['vw', 'sz', 'ji', 'bf', 'dt', 'pb', 'kg'].some(
                  (pair) => pair.includes(x) && pair.includes(y),
                )
              ? 0.36
              : vowels.includes(x) && vowels.includes(y)
                ? 0.6
                : 1;
      d[i][j] = Math.min(
        d[i - 1][j] + cost(x),
        d[i][j - 1] + cost(y),
        d[i - 1][j - 1] + sub,
      );
      if (i > 1 && j > 1 && x === b[j - 2] && a[i - 2] === y)
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 0.62);
    }
  return d[a.length][b.length];
}
const entries = [
  ...vocabulary,
  ...Object.entries({
    shriman: 'श्रीमान',
    kendra: 'केंद्र',
    kala: 'काला',
    rang: 'रंग',
    kripya: 'कृपया',
    parwal: 'परवल',
    aavedan: 'आवेदन',
    jiladhikari: 'जिलाधिकारी',
    adhisuchna: 'अधिसूचना',
    prativedan: 'प्रतिवेदन',
    anugyapti: 'अनुज्ञप्ति',
    nibandhan: 'निबंधन',
    chikitsa: 'चिकित्सा',
    pradhanacharya: 'प्रधानाचार्य',
    nyayalay: 'न्यायालय',
    chatravriti: 'छात्रवृत्ति',
    pradhikaran: 'प्राधिकरण',
    bhugtan: 'भुगतान',
    khatadharak: 'खाताधारक',
    siliguri: 'सिलीगुड़ी',
  }),
];
export function fuzzy(key: string) {
  if (key.length < 5 || key.length > 22) return [];
  return entries
    .filter(([r]) => r[0] === key[0] && Math.abs(r.length - key.length) <= 2)
    .map(([r, h]) => ({ h, c: distance(key, r) }))
    .filter((v) => v.c <= 1.12)
    .sort((a, b) => a.c - b.c)
    .slice(0, 4);
}
export function revise(left: string, word: string) {
  if (!enabledModel()) return left;
  if (
    /^(केंद्र|केन्द्र|प्रदर्शनी|संग्रहालय|अकादमी|विद्यालय|दीर्घा|महाविद्यालय|मंच)$/.test(
      word,
    )
  )
    return left.replace(/(^|\s)काला(\s+)$/u, '$1कला$2');
  if (/^(रंग|कपड़ा|धागा|कोट|नमक|धन)$/.test(word))
    return left.replace(/(^|\s)कला(\s+)$/u, '$1काला$2');
  return left;
}
