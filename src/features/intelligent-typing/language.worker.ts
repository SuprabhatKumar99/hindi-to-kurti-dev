import { rank, type Model, type Query } from './rank';
let words: string[] = [],
  grams: Model = {};
let ready: Promise<void>;
let latest = 0;
self.onmessage = async ({
  data,
}: {
  data: { base?: string; id: number; q: Query };
}) => {
  if (data.base) {
    const get = async (name: string) => {
      const res = await fetch(new URL(name, data.base));
      if (!res.ok) throw Error(name);
      return res;
    };
    ready = Promise.all([
      get('words.txt').then((r) => r.text()),
      get('grams.json').then((r) => r.json()),
    ])
      .then(([text, model]) => {
        words = text.split('\n');
        grams = model;
      })
      .catch(() => self.postMessage({ error: true }));
    return;
  }
  latest = data.id;
  await ready;
  if (latest === data.id)
    self.postMessage({ id: data.id, list: rank(words, grams, data.q) });
};
