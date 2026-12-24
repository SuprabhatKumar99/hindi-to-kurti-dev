import { categories } from './domains';
import { englishSuggestions, romanMatches } from './bilingual';
import { complete, predict, phrases } from './engine';
import { rankUsage, type Usage, type TypingSettings } from './preferences';
import { fallback } from '../transliteration/engine/fallback';
export type Model = Record<string, Record<string, number>>;
export type Query = {
  english?: boolean;
  domain?: string;
  prefix: string;
  context: string;
  config: TypingSettings;
  custom: string[];
  usage: Usage;
  personal: Record<string, string>;
  exact: string[];
  spelling: string[];
};
export function rank(
  words: string[],
  grams: Model,
  q: Query,
  english = '',
  romanData = '',
) {
  if (q.english) return englishSuggestions(english, q);
  const { config: c, usage, personal, exact } = q;
  const prefix = q.prefix.normalize().toLowerCase();
  const roman = /^[a-z]+$/.test(prefix);
  const key = roman ? fallback(prefix) : prefix;
  const history = q.context.normalize().trim().split(/\s+/).slice(-2);
  const uni = grams[''] ?? {},
    bi = grams[history.at(-1) ?? ' '] ?? {},
    tri = history.length === 2 ? (grams[history.join(' ')] ?? {}) : {};
  const topic =
    q.domain && Object.hasOwn(categories, q.domain) ? categories[q.domain] : [];
  const scores = new Map<string, number>();
  function offer(w: string, bonus = 0, force = false) {
    if (
      !w ||
      (!force && prefix && !w.startsWith(key)) ||
      (!roman && w === prefix)
    )
      return;
    const first = w.split(' ')[0];
    const s =
      bonus +
      (topic.includes(w) ? 14 : 0) +
      Math.log1p(uni[first] ?? 0) +
      3 * Math.log1p(bi[first] ?? 0) +
      6 * Math.log1p(tri[first] ?? 0) +
      (c.learning ? 8 * rankUsage(w, usage) : 0) -
      first.length * 0.12;
    if (s > (scores.get(w) ?? -Infinity)) scores.set(w, s);
  }
  if (prefix && c.autocomplete) {
    if (roman)
      for (const w of romanMatches(romanData, words, prefix)) offer(w, 7, true);
    for (const term of topic) offer(term, 8);
    let l = 0,
      r = words.length;
    while (l < r) {
      const m = (l + r) >> 1;
      if (words[m] < key) l = m + 1;
      else r = m;
    }
    for (; l < words.length && words[l].startsWith(key); l++) offer(words[l]);
    for (const w of complete(prefix, personal, 100)) offer(w, 4, true);
    for (const w of q.spelling) offer(w, 6);
    for (const [r, w] of Object.entries(personal))
      if (r.startsWith(prefix) || w.startsWith(key)) offer(w, 9, true);
  }
  if ((prefix && c.autocomplete) || (!prefix && c.prediction)) {
    for (const w of Object.keys(bi)) offer(w);
    for (const w of Object.keys(tri)) offer(w);
    for (const w of predict(q.context)) {
      const matched = phrases.some((p) =>
        (' ' + p + ' ').includes(' ' + history.join(' ') + ' ' + w + ' '),
      );
      offer(w, matched ? 32 : 2);
    }
    if (c.learning)
      for (const w of Object.keys(usage))
        if (/[ऀ-ॿ]/u.test(w) && (!w.includes(' ') || c.phrases)) offer(w);
  }
  if (c.phrases && (!prefix || c.autocomplete)) {
    for (const p of [
      ...phrases,
      ...topic,
      ...q.custom,
      ...(c.learning
        ? Object.keys(usage).filter(
            (w) => w.includes(' ') && usage[w].count > 1,
          )
        : []),
    ]) {
      const parts = p.split(' '),
        ctx = q.context.trim().split(/\s+/);
      for (let n = Math.min(ctx.length, parts.length - 1); n >= 0; n--) {
        if (n && ctx.slice(-n).join(' ') !== parts.slice(0, n).join(' '))
          continue;
        if (n || prefix)
          offer(
            parts.slice(n).join(' '),
            q.custom.includes(p) ? 38 : topic.includes(p) ? 33 : 16,
          );
        break;
      }
    }
  }
  exact.forEach((w, i) =>
    offer(w, (personal[prefix] === w ? 100 : w === prefix ? 10 : 55) - i, true),
  );
  if (!prefix && c.prediction) {
    const hints: Record<string, string[]> = {
      मैं: ['हूँ', 'आज', 'आपसे', 'अपने'],
      आप: ['कैसे', 'क्या', 'कब', 'से'],
      भारत: ['में', 'के', 'का', 'एक'],
      मेरा: ['नाम', 'देश', 'घर'],
      नमस्ते: ['आप', 'जी', 'मित्र'],
      कृपया: ['मुझे', 'इस', 'ध्यान'],
      'आप कैसे': ['हैं'],
      सेवा: ['में'],
      जिला: ['परिवहन', 'कार्यालय', 'अधिकारी'],
      परिवहन: ['विभाग', 'पदाधिकारी', 'कार्यालय'],
      वाहन: ['संख्या', 'पंजीकरण'],
      आवेदन: ['पत्र', 'के', 'की'],
      सविनय: ['निवेदन'],
      प्रमाण: ['पत्र'],
      निवेदन: ['है'],
      आपके: ['द्वारा', 'लिए', 'साथ'],
      'मेरा नाम': ['है'],
      'मैं एक': ['छात्र', 'छात्रा'],
      'आज का': ['दिन', 'मौसम'],
    };
    for (const k of new Set([history.join(' '), history.at(-1) ?? '']))
      if (Object.hasOwn(hints, k))
        hints[k].forEach((w, i) => offer(w, 39 - i * 3));
    for (const w of ['के', 'ने', 'को', 'से', 'में', 'है', 'और', 'का', 'की'])
      if (!scores.has(w)) scores.set(w, -10);
  }
  return [...scores]
    .sort((a, b) => b[1] - a[1])
    .slice(0, c.limit)
    .map(([w]) => w);
}
