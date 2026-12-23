import { vocabulary } from '../transliteration/dictionary/words';
export type Mode = 'disabled' | 'suggestions' | 'automatic';
export type Candidate = { word: string; distance: number };
export type Issue = {
  start: number;
  end: number;
  word: string;
  category: 'spelling' | 'context';
  candidates: Candidate[];
  confidence: 'uncertain' | 'high';
};
export const normalize = (s: string) => s.normalize('NFC');
export const administrative =
  'आदरणीय महोदय महोदया अध्यक्ष उपाध्यक्ष सचिव आवेदन निवेदन प्रार्थना कार्यालय अधिकारी कर्मचारी प्रधानाचार्य विद्यालय विश्वविद्यालय प्रमाणपत्र हस्ताक्षर अनुमोदन अनुमति अनुपस्थिति अवकाश आवश्यक अनिवार्य अधिसूचना सूचना निर्देश संबंधित दिनांक विषय संलग्न भवदीय धन्यवाद कृपया सविनय विभाग मंत्रालय शासन सरकार प्रशासन प्रबंधन आदेश परिपत्र ज्ञापन प्रस्ताव प्रतिवेदन विवरण अभिलेख पंजीकरण सत्यापन प्रमाणीकरण प्रतिलिपि संलग्नक प्राप्ति प्रेषक प्राप्तकर्ता संदर्भ क्रमांक संख्या सूची समिति सदस्य बैठक कार्यवाही कार्यवृत्त निर्णय संकल्प अनुशासन नियुक्ति पदोन्नति स्थानांतरण सेवानिवृत्ति वेतन भत्ता भुगतान लेखा बजट व्यय आय व्याख्या स्पष्टीकरण अनुरोध अनुस्मारक स्वीकृति अस्वीकृति अधिकार दायित्व उत्तरदायित्व अधिनियम नियम विनियम प्रावधान संशोधन अनुसूची प्रक्रिया कार्यान्वयन निरीक्षण परीक्षण मूल्यांकन प्रशिक्षण उपस्थिति पंजी सूचना विभागीय शैक्षणिक परीक्षा परिणाम अंकपत्र पहचान पात्रता योग्यता चयन साक्षात्कार शिकायत निवारण सहायता सहयोग वितरण आवंटन आपूर्ति सामग्री उपकरण संसाधन योजना परियोजना प्रगति प्रतिपूर्ति'.split(
    ' ',
  );
const words = new Set(
  [
    ...vocabulary.map((x) => x[1]),
    ...administrative,
    'कि',
    'में',
    'वहाँ',
    'जाना',
    'हैं',
  ].map(normalize),
);
const units = (s: string) => Array.from(normalize(s));
const matras = /[ािीुूृेैोौंँ़्]/u;
export function distance(a: string, b: string) {
  const x = units(a),
    y = units(b);
  const d = Array.from({ length: x.length + 1 }, () =>
    Array<number>(y.length + 1).fill(0),
  );
  for (let i = 1; i <= x.length; i++)
    d[i][0] = d[i - 1][0] + (matras.test(x[i - 1]) ? 0.5 : 1);
  for (let j = 1; j <= y.length; j++)
    d[0][j] = d[0][j - 1] + (matras.test(y[j - 1]) ? 0.5 : 1);
  for (let i = 1; i <= x.length; i++)
    for (let j = 1; j <= y.length; j++) {
      d[i][j] = Math.min(
        d[i - 1][j] + (matras.test(x[i - 1]) ? 0.5 : 1),
        d[i][j - 1] + (matras.test(y[j - 1]) ? 0.5 : 1),
        d[i - 1][j - 1] +
          (x[i - 1] === y[j - 1]
            ? 0
            : matras.test(x[i - 1]) && matras.test(y[j - 1])
              ? 0.5
              : 1),
      );
      if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 0.75);
    }
  return d[x.length][y.length];
}
// Symmetric deletion index; two code-point deletions cover common matra errors.
function deletes(word: string) {
  const seen = new Set([word]);
  let level = [word];
  for (let depth = 0; depth < 2; depth++) {
    const next: string[] = [];
    for (const w of level) {
      const chars = units(w);
      for (let i = 0; i < chars.length; i++) {
        const key = chars
          .slice(0, i)
          .concat(chars.slice(i + 1))
          .join('');
        if (!seen.has(key)) {
          seen.add(key);
          next.push(key);
        }
      }
    }
    level = next;
  }
  return seen;
}
const index = new Map<string, Set<string>>();
for (const w of words) {
  for (const key of deletes(w)) {
    let bucket = index.get(key);
    if (!bucket) {
      bucket = new Set();
      index.set(key, bucket);
    }
    bucket.add(w);
  }
}
export function suggestCorrections(word: string): Candidate[] {
  if (units(word).length > 64) return [];
  const pool = new Set<string>();
  for (const key of deletes(normalize(word)))
    for (const w of index.get(key) ?? []) pool.add(w);
  return [...pool]
    .map((w) => ({ word: w, distance: distance(word, w) }))
    .filter((c) => c.distance > 0 && c.distance <= 1)
    .sort(
      (a, b) => a.distance - b.distance || a.word.localeCompare(b.word, 'hi'),
    )
    .slice(0, 5);
}
export const safePairs: Record<string, string> = {
  परिक्षा: 'परीक्षा',
  विधालय: 'विद्यालय',
  आर्शीवाद: 'आशीर्वाद',
  दुरभाष: 'दूरभाष',
  अनुमती: 'अनुमति',
  सिथति: 'स्थिति',
  कर्मचारीयों: 'कर्मचारियों',
  उपयोगीता: 'उपयोगिता',
  सम्बन्धीत: 'सम्बन्धित',
  निवदेन: 'निवेदन',
  कृप्या: 'कृपया',
  आवश्यक्य: 'आवश्यक',
  विद्यालाय: 'विद्यालय',
  धन्यावाद: 'धन्यवाद',
};
export function checkSpelling(
  text: string,
  personal: string[] = [],
): { text: string; issues: Issue[] } {
  const issues: Issue[] = [];
  const ignored = new Set(
    personal.filter((w) => typeof w === 'string').map(normalize),
  );
  const cache = new Map<string, Candidate[]>();
  for (const m of text.matchAll(/\[\[[\s\S]*?(?:\]\]|$)|\S+/gu)) {
    if (m[0].startsWith('[[') || /[a-z0-9@/\\]/iu.test(m[0])) continue;
    for (const t of m[0].matchAll(/[\p{Script=Devanagari}\u200c\u200d]+/gu)) {
      const word = t[0],
        w = normalize(word),
        start = m.index! + t.index!,
        end = start + word.length;
      if (!/\p{L}/u.test(w) || ignored.has(w)) continue;
      const before = text.slice(Math.max(0, start - 40), start),
        after = text.slice(end, end + 40);
      const context =
        w === 'है' &&
        /(?:^|\s)(?:आप|वे|हम|बच्चे)(?:\s+[ऀ-ॣ]+){0,3}\s+$/u.test(before)
          ? 'हैं'
          : w === 'हैं' && /(?:^|\s)मैं\s+$/u.test(before)
            ? 'हूँ'
            : w === 'है' && /(?:^|\s)मैं(?:\s+[ऀ-ॣ]+){0,2}\s+$/u.test(before)
              ? 'हूँ'
              : w === 'है' && /(?:^|\s)तुम\s+$/u.test(before)
                ? 'हो'
                : w === 'मैं' && /सेवा\s+$/u.test(before)
                  ? 'में'
                  : w === 'की' && /निवेदन\s+है\s+$/u.test(before)
                    ? 'कि'
                    : w === 'कहा' &&
                        /आप\s+$/u.test(before) &&
                        /^\s+हैं/u.test(after)
                      ? 'कहाँ'
                      : w === 'मे' &&
                          /घर\s+$/u.test(before) &&
                          /^\s+है/u.test(after)
                        ? 'में'
                        : w === 'वहा' &&
                            /मुझे\s+$/u.test(before) &&
                            /^\s+जाना/u.test(after)
                          ? 'वहाँ'
                          : undefined;
      if (context) {
        issues.push({
          start,
          end,
          word,
          category: 'context',
          confidence: 'uncertain',
          candidates: [{ word: context, distance: distance(w, context) }],
        });
        continue;
      }
      if (words.has(w)) continue;
      const safe = Object.hasOwn(safePairs, w) ? safePairs[w] : undefined;
      let candidates = cache.get(w);
      if (!candidates) {
        candidates = safe
          ? [{ word: safe, distance: distance(w, safe) }]
          : suggestCorrections(w);
        cache.set(w, candidates);
      }
      if (candidates.length)
        issues.push({
          start,
          end,
          word,
          category: 'spelling',
          confidence: safe ? 'high' : 'uncertain',
          candidates,
        });
    }
  }
  return { text, issues };
}
export function applyCorrection(
  text: string,
  issue: Issue,
  replacement: string,
) {
  if (text.slice(issue.start, issue.end) !== issue.word) return text;
  return text.slice(0, issue.start) + replacement + text.slice(issue.end);
}
export function autoCorrect(text: string, personal: string[] = []) {
  const applied = checkSpelling(text, personal).issues.filter(
    (i) => i.category === 'spelling' && i.confidence === 'high',
  );
  return {
    text: applied.reduceRight(
      (s, i) => applyCorrection(s, i, i.candidates[0].word),
      text,
    ),
    applied,
  };
}
