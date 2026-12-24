import { useState, useRef } from 'react';
import type { Editor } from '@tiptap/react';
import type { Mark } from '@tiptap/pm/model';
import { diffWordsWithSpace } from 'diff';
import { hindi } from './tools';
import { mergeBody, type Office } from './office';
import { download } from '../documents/export';
import { exportWord } from './export';
import type { Doc } from '../documents/model';
export function OfficePanel({
  ed,
  options: o,
  set,
  insert,
  docs,
  text,
  margin,
  font,
  size,
  line,
  notify,
  finish,
}: {
  ed: Editor;
  options: Office;
  set: (o: Office) => void;
  insert: (s: string) => void;
  docs: Doc[];
  text: string;
  margin: number;
  font: string;
  size: number;
  line: number;
  notify: (s: string) => void;
  finish: () => void;
}) {
  const [note, comment] = useState(''),
    [ref, prefix] = useState(
      () => localStorage.getItem('ht-letter-series') || 'पत्र',
    ),
    [seq, count] = useState(() =>
      Number(localStorage.getItem('ht-serial') || 1),
    ),
    [rows, load] = useState<string[][]>([]),
    [busy, run] = useState(false);
  const [templates, store] = useState<Record<string, string>>(() =>
    JSON.parse(localStorage.getItem('ht-letters') || '{}'),
  );
  const [other, compare] = useState(''),
    [check, diff] = useState(false);
  const painter = useRef<readonly Mark[]>([]);
  function update(p: Partial<Office>) {
    set({ ...o, ...p });
  }
  function library(next: Record<string, string>) {
    try {
      localStorage.setItem('ht-letters', JSON.stringify(next));
      store(next);
    } catch {
      notify('Storage is full');
    }
  }
  const selected = () =>
    ed.state.doc.textBetween(
      ed.state.selection.from,
      ed.state.selection.to,
      ' ',
    );
  const baseline = other ? docs.find((d) => d.id === other)?.text : o.baseline;
  return (
    <details className="officeSuite">
      <summary>Office · Page settings, review and mail merge</summary>
      <div className="suiteGrid">
        <section>
          <h3>Page design</h3>
          {(['header', 'footer', 'watermark'] as const).map((k) => (
            <label key={k}>
              {k}
              <input
                aria-label={'Page ' + k}
                value={o[k]}
                maxLength={k === 'watermark' ? 42 : 140}
                onChange={(e) => update({ [k]: e.target.value })}
              />
            </label>
          ))}
          <div className="officeRow">
            <label>
              <input
                type="checkbox"
                checked={o.numbered}
                onChange={(e) => update({ numbered: e.target.checked })}
              />{' '}
              Page numbers
            </label>
            <label>
              <input
                type="checkbox"
                checked={o.landscape}
                onChange={(e) => update({ landscape: e.target.checked })}
              />{' '}
              Landscape
            </label>
          </div>
          <div className="officeRow">
            <label>
              First line{' '}
              <select
                value={o.indent}
                onChange={(e) => update({ indent: +e.target.value })}
              >
                {[0, 16, 32, 48, 64].map((i) => (
                  <option key={i} value={i}>
                    {i}px
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tab width{' '}
              <select
                value={o.tab}
                onChange={(e) => update({ tab: +e.target.value })}
              >
                {[2, 4, 6, 8].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <button onClick={() => insert('\t')}>Insert tab</button>
          </div>
          <div className="officeRow">
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                const s = ed.state.selection;
                painter.current = s.empty
                  ? s.$from.marks()
                  : (ed.state.doc.nodeAt(s.from)?.marks ?? []);
                notify('Style copied. Select the destination and apply.');
              }}
            >
              Copy style
            </button>
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                if (ed.state.selection.empty)
                  return notify('Select the destination text');
                const chain = ed.chain().focus().unsetAllMarks();
                for (const m of painter.current)
                  chain.setMark(m.type.name, m.attrs);
                chain.run();
              }}
            >
              Apply style
            </button>
            <button
              onClick={() =>
                document
                  .querySelector<HTMLInputElement>(
                    '.layoutMenu input[type=file]',
                  )
                  ?.click()
              }
            >
              Signature or stamp
            </button>
          </div>
          <small>
            Use your own image. Header, footer and numbering appear in Word and
            page proof. Watermarks apply to the proof and its printout.
          </small>
        </section>
        <section>
          <h3>Office correspondence</h3>
          <div className="officeRow">
            <input
              aria-label="Reference prefix"
              value={ref}
              maxLength={40}
              onChange={(e) => prefix(e.target.value)}
            />
            <input
              aria-label="Next reference"
              type="number"
              min={1}
              value={seq}
              onChange={(e) => count(+e.target.value)}
            />
          </div>
          <div className="officeRow">
            <button
              disabled={!Number.isSafeInteger(seq) || seq < 1}
              onClick={() => {
                insert(
                  ref +
                    '/' +
                    new Date().getFullYear() +
                    '/' +
                    String(seq).padStart(4, '0'),
                );
                localStorage.setItem('ht-letter-series', ref);
                localStorage.setItem('ht-serial', String(seq + 1));
                count(seq + 1);
              }}
            >
              Insert पत्रांक
            </button>
            <button
              onClick={() =>
                insert(
                  hindi(
                    new Date().toLocaleDateString('hi-IN', {
                      dateStyle: 'long',
                    }),
                  ),
                )
              }
            >
              Hindi date
            </button>
            <button
              onClick={() => {
                const title = prompt('Subject / विषय');
                if (title)
                  ed.chain()
                    .focus()
                    .insertContent({
                      type: 'paragraph',
                      content: [
                        {
                          type: 'text',
                          text: 'विषय — ' + title,
                          marks: [{ type: 'bold' }],
                        },
                      ],
                    })
                    .run();
              }}
            >
              विषय
            </button>
          </div>
          <select
            aria-label="Designation"
            value=""
            onChange={(e) => insert(e.target.value)}
          >
            <option value="">Insert designation</option>
            {[
              'जिला परिवहन पदाधिकारी',
              'सहायक परिवहन आयुक्त',
              'जिलाधिकारी',
              'शाखा प्रबंधक',
              'प्रधानाचार्य',
              'मुख्य चिकित्सा पदाधिकारी',
              'प्रखंड विकास पदाधिकारी',
              'सचिव',
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <div className="officeRow">
            <button
              onClick={() => {
                const key = prompt(
                  'Save selected text or draft as a named template',
                );
                if (key?.trim())
                  library({ ...templates, [key.trim()]: selected() || text });
              }}
            >
              Save template
            </button>
            <button
              onClick={() => {
                const key = prompt('Letterhead name');
                if (key?.trim())
                  library({ ...templates, [key.trim()]: o.header });
              }}
            >
              Save header
            </button>
          </div>
          {Object.entries(templates).map(([k, v]) => (
            <div className="officeRow" key={k}>
              {k}
              <button onClick={() => insert(v)}>Insert</button>
              <button onClick={() => update({ header: v.slice(0, 140) })}>
                As header
              </button>
              <button
                onClick={() => {
                  const n = { ...templates };
                  delete n[k];
                  library(n);
                }}
              >
                Remove
              </button>
            </div>
          ))}
          <small>
            Templates and the counter are local to this browser. Verify numbers
            before issuing letters.
          </small>
        </section>
        <section>
          <h3>Changes & comments</h3>
          <div className="officeRow">
            <button
              disabled={text.length > 200000}
              onClick={() => {
                update({ baseline: text });
                compare('');
                diff(true);
              }}
            >
              Track from here
            </button>
            {o.baseline !== undefined && (
              <>
                <button
                  onClick={() => {
                    update({ baseline: undefined });
                    diff(false);
                  }}
                >
                  Accept changes
                </button>
                <button
                  onClick={() => {
                    if (
                      confirm(
                        'Replace this draft with the tracked plain text? Formatting will be removed.',
                      )
                    ) {
                      ed.commands.setContent(
                        {
                          type: 'doc',
                          content: o
                            .baseline!.split('\n')
                            .map((t) => ({
                              type: 'paragraph',
                              content: t ? [{ type: 'text', text: t }] : [],
                            })),
                        },
                        true,
                      );
                      update({ baseline: undefined });
                    }
                  }}
                >
                  Revert text
                </button>
              </>
            )}
          </div>
          <select
            value={other}
            aria-label="Compare document"
            onChange={(e) => {
              compare(e.target.value);
              diff(true);
            }}
          >
            <option value="">Compare against tracked text</option>
            {docs
              .filter((d) => !d.deleted)
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
          </select>
          {baseline !== undefined && (
            <button onClick={() => diff(!check)}>
              {check ? 'Hide comparison' : 'Show comparison'}
            </button>
          )}
          <textarea
            placeholder="Comment on selection"
            aria-label="Comment"
            maxLength={700}
            value={note}
            onChange={(e) => comment(e.target.value)}
          />
          <button
            disabled={!note.trim() || o.notes.length >= 100}
            onClick={() => {
              update({
                notes: [
                  ...o.notes,
                  (selected() ? '«' + selected().slice(0, 220) + '» ' : '') +
                    note,
                ],
              });
              comment('');
            }}
          >
            Add comment
          </button>
          {o.notes.map((n, i) => (
            <p key={i}>
              {n}{' '}
              <button
                onClick={() =>
                  update({ notes: o.notes.filter((_, j) => i !== j) })
                }
              >
                Resolve
              </button>
            </p>
          ))}
          <small>
            Text snapshots and comments are saved with the local document. They
            are excluded from Word.
          </small>
        </section>
        <section>
          <h3>Mail merge</h3>
          <p>
            Use fields like {'{{name}}'} in your letter. Choose a CSV or XLSX
            with matching column headings. Up to 100 recipients. Output uses
            plain body text.
          </p>
          <input
            type="file"
            accept=".csv,.xlsx"
            aria-label="Recipient spreadsheet"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              load([]);
              if (!file) return;
              try {
                if (file.size > 3000000) throw Error('Maximum 3 MB');
                const table = /\.xlsx$/i.test(file.name)
                  ? await (await import('read-excel-file')).default(file)
                  : (await import('papaparse')).default.parse<string[]>(
                      await file.text(),
                      { skipEmptyLines: true },
                    ).data;
                if (
                  table.length < 2 ||
                  table.length > 101 ||
                  table[0].length > 60
                )
                  throw Error('Check column headings and row count');
                const all = table.map((row) =>
                  row.map((v) =>
                    v instanceof Date
                      ? v.toLocaleDateString('en-IN')
                      : String(v ?? '').trim(),
                  ),
                );
                if (
                  all[0].includes('') ||
                  new Set(all[0]).size !== all[0].length
                )
                  throw Error('Use distinct, nonempty headers');
                load(all);
              } catch (err) {
                notify(String(err));
              }
            }}
          />
          {rows.length > 1 && (
            <>
              <p>
                {rows.length - 1} recipients · {rows[0].join(', ')}
              </p>
              <button
                disabled={busy}
                onClick={async () => {
                  run(true);
                  try {
                    finish();
                    const body = ed.getText({ blockSeparator: '\n' });
                    const files: Record<string, Uint8Array> = {};
                    for (let i = 1; i < rows.length; i++) {
                      const s = mergeBody(body, rows[0], rows[i]);
                      if (s.length * rows.length > 2000000)
                        throw Error('Reduce batch size');
                      const blob = await exportWord(
                        {
                          type: 'doc',
                          content: s
                            .split('\n')
                            .map((l) => ({
                              type: 'paragraph',
                              content: [{ type: 'text', text: l }],
                            })),
                        },
                        'letter',
                        font,
                        size,
                        line,
                        margin,
                        o,
                        true,
                      );
                      files['letter-' + i + '.docx'] = new Uint8Array(
                        await blob.arrayBuffer(),
                      );
                    }
                    const { zipSync } = await import('fflate');
                    download(
                      new Blob([new Uint8Array(zipSync(files, { level: 0 }))]),
                      'letters.zip',
                    );
                  } catch (err) {
                    notify(String(err));
                  } finally {
                    run(false);
                  }
                }}
              >
                {busy ? 'Creating…' : 'Download merged Word files'}
              </button>
            </>
          )}
        </section>
      </div>
      {check && baseline !== undefined && (
        <div className="compareDoc">
          <div>
            <h3>Original</h3>
            {baseline}
          </div>
          <div>
            <h3>Current · changes</h3>
            {baseline.length + text.length > 50000
              ? text
              : (diffWordsWithSpace(baseline, text, {
                  maxEditLength: 600,
                })?.map((x, i) =>
                  x.removed ? (
                    <del key={i}>{x.value}</del>
                  ) : x.added ? (
                    <ins key={i}>{x.value}</ins>
                  ) : (
                    x.value
                  ),
                ) ?? text)}
          </div>
        </div>
      )}
    </details>
  );
}
