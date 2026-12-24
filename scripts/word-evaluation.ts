import { readFileSync } from 'node:fs';
import { candidates } from '../src/features/transliteration/engine';
const rows = readFileSync('data/dakshina/hi.translit.sampled.test.tsv', 'utf8')
  .trim()
  .split('\n');
let top = 0,
  within = 0,
  n = 0;
for (const row of rows) {
  const [target, latin] = row.split('\t');
  if (!/^[a-z]+$/i.test(latin)) continue;
  n++;
  const choices = candidates(latin).map((c) => c.text.normalize());
  const i = choices.indexOf(target.normalize());
  if (i === 0) top++;
  if (i >= 0 && i < 5) within++;
}
console.log({ n, top, within });
