import { gunzipSync, strFromU8 } from 'fflate';
import dakshina from '../dictionary/attested.txt?raw';
import native from '../dictionary/native.txt?raw';

// Inflate only the two-letter buckets currently being typed. Limit the live cache.
function reader(data: string) {
  const blocks = new Map(
    data
      .trim()
      .split('\n')
      .map((line) => {
        const i = line.indexOf(' ');
        return [line.slice(0, i), line.slice(i + 1)] as const;
      }),
  );
  const cache = new Map<string, string>();
  return (key: string) => {
    const prefix = key.slice(0, 2),
      block = blocks.get(prefix);
    if (!block) return [];
    let rows = cache.get(prefix);
    if (!rows) {
      const bin = atob(block),
        bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      rows = '\n' + strFromU8(gunzipSync(bytes)) + '\n';
      if (cache.size >= 12) cache.delete(cache.keys().next().value!);
      cache.set(prefix, rows);
    }
    const i = rows.indexOf('\n' + key + ' ');
    if (i < 0) return [];
    const start = i + key.length + 2;
    return rows.slice(start, rows.indexOf('\n', start)).split(' ');
  };
}
const seen = reader(dakshina),
  written = reader(native);
export function forms(key: string, normal: string) {
  if (key.length < 3 || key.length > 32) return [];
  const keys = new Set([key, normal]);
  if (key.endsWith('a') && !key.endsWith('aa') && key.length >= 5)
    keys.add(normal.slice(0, -1));
  const words = new Set<string>();
  for (const k of keys) {
    for (const s of seen(k)) words.add(s);
    for (const s of written(k)) words.add(s);
  }
  return [...words];
}
