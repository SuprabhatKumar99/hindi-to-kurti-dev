import { samples } from '../../lib/demo';
import { snapshot } from './storage';
import { profile } from '../intelligent-typing/preferences';
import { createDoc, validateDoc, type Doc } from './model';
import { krutiDevToUnicode } from '../converter/engine';
import { download } from './export';
export const maxBytes = 100_000_000;
export const maxCount = 10000;
export function collectDrafts() {
  const read = (k: string) => JSON.parse(localStorage.getItem(k) ?? 'null');
  const writer = read('hinditype-writer-v1'),
    quick = read('ht-workspace'),
    recovery = read('hinditype-recovery-v1');
  const drafts: Doc[] = [];
  if (
    writer?.content &&
    (writer.text?.trim() ||
      writer.content.content?.some(
        (v: { type: string }) => v.type !== 'paragraph',
      ) ||
      writer.text === undefined)
  ) {
    const d = createDoc(
      ('Draft · ' + writer.title).slice(0, 500),
      writer.text ?? '',
    );
    drafts.push({
      ...d,
      rich: writer.content,
      office: writer.office,
      format: {
        ...d.format,
        font: writer.font,
        size: writer.size,
        line: writer.line,
        margin: writer.margin ?? 1,
      },
    });
  }
  if (recovery)
    drafts.push({
      ...validateDoc(recovery),
      id: crypto.randomUUID(),
      title: ('Draft · ' + recovery.title).slice(0, 500),
    });
  for (const mode of ['phonetic', 'unicode', 'kruti'] as const) {
    const text = quick?.values?.[mode];
    if (text && (quick.edited?.[mode] ?? text !== samples[mode]))
      drafts.push({
        ...createDoc(
          ('Workspace · ' + quick.title + ' · ' + mode).slice(0, 500),
          mode === 'kruti' ? krutiDevToUnicode(text).text : text,
        ),
        mode,
        legacy: mode === 'kruti' ? text : undefined,
      });
  }
  return drafts.map(validateDoc);
}
export async function backup() {
  const data = {
    version: 1,
    ...(await snapshot()),
    typing: await profile(),
    drafts: collectDrafts(),
  };
  const file = new Blob([JSON.stringify(data)], { type: 'application/json' });
  if (
    file.size > maxBytes ||
    data.documents.length + data.drafts.length > maxCount
  )
    throw Error(
      'Backup exceeds 100 MB or 10,000 entries. Export individual documents before clearing storage.',
    );
  download(file, 'HindiType-backup.json');
  localStorage.setItem('ht-backup', String(Date.now()));
}
