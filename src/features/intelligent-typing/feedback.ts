import { settings } from './preferences';
export type Feedback = {
  rejected: Record<string, number>;
  shortcuts: Record<string, string>;
};
export function validateFeedback(v: Feedback): Feedback {
  if (
    !v ||
    !v.rejected ||
    !v.shortcuts ||
    typeof v.rejected !== 'object' ||
    typeof v.shortcuts !== 'object' ||
    Array.isArray(v.shortcuts) ||
    Array.isArray(v.rejected) ||
    Object.keys(v.rejected).length > 500 ||
    Object.keys(v.shortcuts).length > 100
  )
    throw Error('Invalid typing feedback');
  for (const [k, n] of Object.entries(v.rejected))
    if (
      !/^[a-z]{1,32}:[ऀ-ॿ]{1,48}$/.test(k) ||
      !Number.isSafeInteger(n) ||
      n < 0 ||
      n > 1000
    )
      throw Error('Invalid rejection');
  for (const [k, s] of Object.entries(v.shortcuts))
    if (
      !/^\/[a-z]{1,20}$/.test(k) ||
      typeof s !== 'string' ||
      !s.trim() ||
      s.length > 400
    )
      throw Error('Use /shortname and up to 400 characters');
  return v;
}
export function feedback(): Feedback {
  try {
    return validateFeedback(
      JSON.parse(localStorage.getItem('ht-coach') || 'null'),
    );
  } catch {
    return { rejected: {}, shortcuts: {} };
  }
}
export function saveFeedback(v: Feedback) {
  localStorage.setItem('ht-coach', JSON.stringify(validateFeedback(v)));
  window.dispatchEvent(new Event('ht-coach'));
}
export function reject(raw: string, choice: string) {
  if (!settings().learning || !choice) return;
  const v = feedback(),
    k = raw.toLowerCase() + ':' + choice;
  if (!/^[a-z]{1,32}:[ऀ-ॿ]{1,48}$/.test(k)) return;
  if (Object.keys(v.rejected).length >= 500 && !v.rejected[k])
    delete v.rejected[Object.keys(v.rejected)[0]];
  v.rejected[k] = Math.min(1000, 1 + (v.rejected[k] || 0));
  try {
    saveFeedback(v);
  } catch {
    /* quota unavailable */
  }
}
