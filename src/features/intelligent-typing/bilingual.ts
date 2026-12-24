import type { Query } from './rank';
import { rankUsage } from './preferences';
// Search a sorted newline-delimited file without allocating a string per dictionary entry.
function* lookup(data: string, key: string) {
  let lo = 0,
    hi = data.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    const start = data.lastIndexOf('\n', mid - 1) + 1;
    if (data.slice(start, start + key.length) < key) {
      const end = data.indexOf('\n', mid);
      lo = end < 0 ? data.length : end + 1;
    } else hi = start;
  }
  while (lo < data.length && data.startsWith(key, lo)) {
    const end = data.indexOf('\n', lo);
    yield data.slice(lo, end < 0 ? undefined : end);
    if (end < 0) return;
    lo = end + 1;
  }
}
const common =
  `application apply applicant appointment approval applied approved appoint appreciate appropriate approach attached attachment attendance attention acknowledgement address administration administrative agreement account action authority authorised authorized available assistance assistant associate acceptance accept acknowledge according additional advance amount annual answer area arrangement arrival before bank board business branch certificate certification change check city clarification class college company complaint complete completed completion computer communication confirmation confirm contact continue copy correction country current customer date day dear decision department departmental details development director district document documents download education email employee employees enclosed enclosure english enquiry exam examination experience family file final financial follow following form forward for from further government grant good great have hello help here hereby high hindi home hope important information inform insurance issue issued job kindly language leave letter local manager meeting message mobile morning name necessary new notice notification number office officer official online order payment pending permission personal phone please position present process project provide public purpose receive received reference regarding regards registration report request required requirements response return review school service services signed sincerely sir state status student subject submit submission submitted support system team technical thank thanks time today training transfer transport university update upload urgent vehicle verification verify work working would write writing year your yours the this that there they their these them then than with will what when where which who how are and can could may should shall you need want like not was were has been also after about best regards happy birthday friend friends tomorrow evening welcome world`.split(
    ' ',
  );
const next: Record<string, string[]> = {
  thank: ['you', 'everyone'],
  'thank you': ['for', 'very', 'so'],
  dear: ['Sir', 'Madam', 'Team'],
  please: ['find', 'send', 'provide', 'confirm', 'review'],
  'please find': ['attached', 'the', 'enclosed'],
  kindly: ['provide', 'consider', 'approve', 'send'],
  i: ['am', 'would', 'have', 'request'],
  'i am': ['writing', 'requesting', 'applying'],
  'i would': ['like', 'request'],
  'would like': ['to'],
  application: ['for', 'form', 'number'],
  for: ['the', 'your', 'a'],
  yours: ['faithfully', 'sincerely'],
  best: ['regards', 'wishes'],
  good: ['morning', 'evening', 'afternoon'],
  district: ['transport', 'office', 'officer'],
  transport: ['department', 'officer', 'office'],
  vehicle: ['registration', 'number'],
  this: ['is', 'letter', 'application'],
  'how are': ['you'],
  how: ['are', 'can'],
  to: ['the', 'be', 'you'],
  the: ['office', 'application', 'department', 'following'],
  in: ['the', 'this', 'my'],
  request: ['for', 'you'],
  'as per': ['your', 'the'],
  with: ['reference', 'regards', 'the'],
  'with reference': ['to'],
  'looking forward': ['to'],
  your: ['application', 'request', 'support'],
  have: ['a', 'been', 'received'],
};
export function englishSuggestions(data: string, q: Query) {
  const { prefix: p, config: c } = q;
  const key = p.toLowerCase();
  if (key ? !c.autocomplete : !c.prediction) return [];
  const history = q.context.toLowerCase().trim().split(/\s+/).slice(-2);
  const scores = new Map<string, number>();
  function offer(w: string, score: number) {
    const k = w.toLowerCase();
    if (k === key || !k.startsWith(key) || !/^([a-z]+)$/.test(k)) return;
    const s = score + (c.learning ? 8 * rankUsage(k, q.usage) : 0);
    if (s > (scores.get(k) ?? -Infinity)) scores.set(k, s);
  }
  for (const ctx of [history.join(' '), history.at(-1) ?? '']) {
    if (Object.hasOwn(next, ctx))
      next[ctx].forEach((w, i) => offer(w, 100 - i));
  }
  if (key) {
    common.forEach((w, i) => offer(w, 40 - i / 100));
    if (c.learning) for (const word of Object.keys(q.usage)) offer(word, 20);
    if (key.length >= 2)
      for (const word of lookup(data, key)) offer(word, -word.length);
  }
  return [...scores]
    .sort((a, b) => b[1] - a[1])
    .slice(0, c.limit)
    .map(([w]) =>
      p.length > 1 && p === p.toUpperCase()
        ? w.toUpperCase()
        : /^[A-Z]/.test(p)
          ? w[0].toUpperCase() + w.slice(1)
          : w,
    );
}
export function romanMatches(data: string, words: string[], prefix: string) {
  const k = prefix
    .toLowerCase()
    .replace(/w/g, 'v')
    .replace(/aa+/g, 'a')
    .replace(/ee|ii/g, 'i')
    .replace(/oo|uu/g, 'u');
  const hits: string[] = [];
  if (k.length >= 3)
    for (const row of lookup(data, k)) {
      const i = row.indexOf(' ');
      const word = words[Number(row.slice(i + 1))];
      if (word) hits.push(word);
      if (hits.length >= 1500) break;
    }
  return hits;
}
