import {
  feedback,
  validateFeedback,
  saveFeedback,
  type Feedback,
} from './feedback';
export type TypingSettings = {
  autocomplete: boolean;
  prediction: boolean;
  phrases: boolean;
  ghost: boolean;
  learning: boolean;
  tab: boolean;
  limit: number;
};
export const defaults: TypingSettings = {
  autocomplete: true,
  prediction: true,
  phrases: true,
  ghost: true,
  learning: true,
  tab: true,
  limit: 5,
};
export function settings(): TypingSettings {
  try {
    const raw = JSON.parse(
      localStorage.getItem('hinditype-intelligent-settings') ?? '{}',
    );
    return {
      ...defaults,
      ...Object.fromEntries(
        Object.entries(defaults)
          .filter(([k, v]) => typeof raw[k] === typeof v)
          .map(([k]) => [
            k,
            k === 'limit'
              ? Math.max(3, Math.min(5, Math.round(raw[k])))
              : raw[k],
          ]),
      ),
    };
  } catch {
    return defaults;
  }
}
export function saveSettings(s: TypingSettings) {
  localStorage.setItem('hinditype-intelligent-settings', JSON.stringify(s));
}
export type Usage = Record<string, { count: number; last: number }>;
export function rankUsage(word: string, usage: Usage, now = Date.now()) {
  const entry = Object.hasOwn(usage, word) ? usage[word] : undefined;
  return entry
    ? Math.log1p(entry.count) *
        Math.exp(-Math.max(0, now - entry.last) / 2592000000)
    : 0;
}
function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open('hinditype-language', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('preferences');
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
export async function readUsage(): Promise<Usage> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction('preferences');
    const r = t.objectStore('preferences').get('usage');
    r.onsuccess = () => resolve(r.result ?? {});
    r.onerror = () => reject(r.error);
    t.oncomplete = () => d.close();
    t.onabort = () => d.close();
  });
}
export async function writeUsage(word?: string): Promise<void> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction('preferences', 'readwrite');
    const store = t.objectStore('preferences');
    if (!word) store.delete('usage');
    else {
      const r = store.get('usage');
      r.onsuccess = () => {
        const u: Usage = r.result ?? {};
        const old = Object.hasOwn(u, word) ? u[word] : undefined;
        if (!old && Object.keys(u).length >= 20000) delete u[Object.keys(u)[0]];
        u[word] = {
          count:
            1 +
            (old
              ? old.count *
                Math.exp(-Math.max(0, Date.now() - old.last) / 2592000000)
              : 0),
          last: Date.now(),
        };
        store.put(u, 'usage');
      };
    }
    t.oncomplete = () => {
      d.close();
      resolve();
    };
    t.onabort = () => {
      d.close();
      reject(t.error);
    };
  });
}

import { repository, validate } from '../transliteration/dictionary/repository';
import {
  loadPersonal,
  savePersonal,
  validatePersonal,
} from '../spellcheck/personal';
export function validatePhrases(x: unknown): string[] {
  if (
    !Array.isArray(x) ||
    x.length > 500 ||
    x.some(
      (p) =>
        typeof p !== 'string' ||
        p.length > 200 ||
        !/^\p{Script=Devanagari}+(?: \p{Script=Devanagari}+)+$/u.test(p),
    )
  )
    throw Error(
      'Use 2 or more Hindi words, up to 200 characters and 500 phrases.',
    );
  return [...new Set(x.map((p) => p.normalize()))];
}
export function customPhrases() {
  try {
    return validatePhrases(
      JSON.parse(localStorage.getItem('ht-phrases') ?? '[]'),
    );
  } catch {
    return [];
  }
}
export function savePhrases(p: string[]) {
  localStorage.setItem('ht-phrases', JSON.stringify(validatePhrases(p)));
}
export function validateProfile(input: unknown) {
  const x = input as {
    version: number;
    feedback?: Feedback;
    config: TypingSettings;
    custom: string[];
    usage: Usage;
    dictionary: unknown;
    spelling: unknown;
  };
  if (
    x?.version !== 1 ||
    !x.config ||
    Object.entries(defaults).some(
      ([k, v]) => typeof x.config[k as keyof TypingSettings] !== typeof v,
    ) ||
    ![3, 4, 5].includes(x.config.limit) ||
    !x.usage ||
    typeof x.usage !== 'object' ||
    Array.isArray(x.usage) ||
    Object.keys(x.usage).length > 20000
  )
    throw Error('Invalid typing profile');
  const usage: Usage = Object.create(null);
  for (const [w, v] of Object.entries(x.usage)) {
    if (
      !w ||
      w.length > 200 ||
      !/^([\u0900-\u097f a-z])+$/iu.test(w) ||
      Object.hasOwn(Object.prototype, w) ||
      !Number.isFinite(v?.count) ||
      v.count < 0 ||
      !Number.isSafeInteger(v.last) ||
      v.last < 0
    )
      throw Error('Invalid learned entry');
    usage[w] = { count: v.count, last: v.last };
  }
  return {
    version: 1,
    config: x.config,
    feedback:
      x.feedback === undefined ? undefined : validateFeedback(x.feedback),
    usage,
    custom: validatePhrases(x.custom),
    dictionary: validate(x.dictionary),
    spelling: validatePersonal(x.spelling),
  };
}
export async function profile() {
  return validateProfile({
    version: 1,
    config: settings(),
    feedback: feedback(),
    custom: customPhrases(),
    usage: await readUsage(),
    dictionary: repository.load(),
    spelling: loadPersonal(),
  });
}
export async function restore(input: unknown) {
  const p = validateProfile(input);
  const d = await db();
  await new Promise<void>((resolve, reject) => {
    const t = d.transaction('preferences', 'readwrite');
    t.objectStore('preferences').put(p.usage, 'usage');
    t.oncomplete = () => {
      d.close();
      resolve();
    };
    t.onabort = () => {
      d.close();
      reject(t.error);
    };
  });
  if (p.feedback) saveFeedback(p.feedback);
  saveSettings(p.config);
  savePhrases(p.custom);
  repository.save(p.dictionary);
  savePersonal(p.spelling);
  return p;
}
