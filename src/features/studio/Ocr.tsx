import { isKruti } from '../../lib/kruti';
import { KrutiOptions, KrutiImport } from '../../components/KrutiFonts';
import { safePairs } from '../spellcheck/engine';
import { enhance } from './enhance';
import { checks } from './proof';
import { fromPdf, fromWord } from './readOffice';
import { unicodeToKrutiDev } from '../converter/engine';
import { createDoc } from '../documents/model';
import { word, download } from '../documents/export';
import { useState, useRef, useEffect } from 'react';
import type { Worker } from 'tesseract.js';
export function Ocr({ insert }: { insert: (text: string) => void }) {
  const [preprocess, adjust] = useState(false);
  const [confidence, show] = useState<{ text: string; score: number }[][]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [pages, setPages] = useState<string[]>([]);
  const [page, go] = useState(0);
  const [office, layout] = useState(false);
  const [batch, bundle] = useState<File[]>([]);
  const [file, pick] = useState<File>();
  const [force, setForce] = useState(false);
  const [font, choose] = useState('Kruti Dev 010');
  const pdf = file?.name.toLowerCase().endsWith('.pdf');
  const docx = file?.name.toLowerCase().endsWith('.docx');
  const [src, set] = useState(''),
    [lang, language] = useState('hin+eng'),
    [result, review] = useState(''),
    [busy, run] = useState(false),
    [status, say] = useState('');
  const worker = useRef<Worker | null>(null),
    ticket = useRef(0);
  useEffect(
    () => () => {
      ticket.current++;
      void worker.current?.terminate();
    },
    [],
  );
  useEffect(
    () => () => {
      if (src) URL.revokeObjectURL(src);
    },
    [src],
  );
  async function scan() {
    const id = ++ticket.current;
    run(true);
    show([]);
    setPages([]);
    go(0);
    review('');
    say('Starting offline OCR…');
    try {
      if (!file) return;
      let stage = '';
      const progress = (msg: string) => {
        if (id !== ticket.current) throw Error('Cancelled');
        stage = msg;
        if (msg) say(msg);
      };
      let scanned = 0;
      const recognize = async (canvas: HTMLCanvasElement) => {
        progress(stage);
        if (++scanned > 20) throw Error('Limit the batch to 20 scanned pages.');
        if (!worker.current) {
          const { createWorker } = await import('tesseract.js');
          const path = new URL('ocr/', document.baseURI).href;
          const w = await createWorker(lang, 1, {
            langPath: path.slice(0, -1),
            corePath: path + 'tesseract-core-lstm.wasm.js',
            workerPath: path + 'worker.min.js',
            workerBlobURL: false,
            gzip: false,
            cacheMethod: 'none',
            logger: (m) => {
              if (id === ticket.current)
                say(
                  stage +
                    ' ' +
                    m.status +
                    ' ' +
                    Math.round(m.progress * 100) +
                    '%',
                );
            },
          });
          if (id !== ticket.current) {
            await w.terminate();
            throw Error('Cancelled');
          }
          worker.current = w;
        }
        const preview = document.createElement('canvas');
        preview.width = Math.min(1500, canvas.width);
        preview.height = Math.max(
          1,
          Math.round((preview.width * canvas.height) / canvas.width),
        );
        preview
          .getContext('2d')!
          .drawImage(canvas, 0, 0, preview.width, preview.height);
        const url = preview.toDataURL('image/jpeg', 0.88);
        setPages((old) => [...old, url]);
        if (preprocess) enhance(canvas);
        const { data } = await worker.current.recognize(
          canvas,
          { rotateAuto: preprocess },
          { text: true, blocks: true },
        );
        progress(stage);
        const words = (data.blocks ?? []).flatMap((b) =>
          b.paragraphs.flatMap((p) =>
            p.lines.flatMap((l) =>
              l.words.map((w) => ({
                text: w.text,
                score: Math.round(w.confidence),
              })),
            ),
          ),
        );
        show((old) => [...old, words]);
        return data.text;
      };
      let value = '';
      if (batch.length > 1) {
        const files: Record<string, Uint8Array> = {};
        const { zipSync } = await import('fflate');
        for (const [i, item] of batch.entries()) {
          progress('File ' + (i + 1) + ' / ' + batch.length);
          const s = await fromPdf(item, force, recognize, (msg) =>
            progress('File ' + (i + 1) + ' · ' + msg),
          );
          if (value.length + s.length > 200000)
            throw Error('Reduce the batch size.');
          value += s + '\n\n';
          const d = createDoc('Scan', s);
          const legacy = isKruti(font);
          d.format.font = legacy ? 'Arial' : font;
          files['scan-' + (i + 1) + '.docx'] = new Uint8Array(
            await (await word(d, legacy, office, font)).arrayBuffer(),
          );
        }
        progress('Preparing download');
        download(
          new Blob([new Uint8Array(zipSync(files, { level: 0 }))]),
          'unreviewed-scans.zip',
        );
      } else if (docx) value = await fromWord(file);
      else if (pdf) value = await fromPdf(file, force, recognize, progress);
      else {
        const image = new Image();
        image.src = src;
        await image.decode();
        if (image.width * image.height > 24000000)
          throw Error('Choose an image under 24 megapixels');
        const canvas = document.createElement('canvas');
        const scale = Math.min(2, 2600 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        value = await recognize(canvas);
      }
      if (id === ticket.current) {
        if (value.length > 200000)
          throw Error('Split this file into shorter sections.');
        review(value.trim());
        say(
          value.trim()
            ? 'Check names, dates, vehicle numbers and handwritten corrections against the original.'
            : 'No readable text. For image-only Word files, save as PDF first.',
        );
      }
    } catch (e) {
      if (ticket.current === id) say(String(e));
    } finally {
      if (ticket.current === id) {
        void worker.current?.terminate();
        worker.current = null;
        run(false);
      }
    }
  }
  const flags = checks(result);
  for (const hit of result.matchAll(/[ऀ-ॿ]+/gu)) {
    if (flags.length >= 35) break;
    if (Object.hasOwn(safePairs, hit[0]))
      flags.push({
        index: hit.index!,
        value: hit[0],
        fix: safePairs[hit[0]],
        label: 'Possible spelling error',
      });
  }
  const warnings = flags.map(({ index, value, label, fix }) => (
    <div className="reviewWarning" key={label + index}>
      <strong>{label}</strong>
      <br />
      {value.slice(0, 110)}
      {fix && (
        <button
          onClick={() =>
            review(
              result.slice(0, index) + fix + result.slice(index + value.length),
            )
          }
        >
          Use {fix}
        </button>
      )}
    </div>
  ));
  return (
    <div className="officeImport">
      <p>
        PDF (20 pages, up to 8 PDFs in a batch), Word (.docx body text), JPG,
        PNG or WebP · 15 MB. Processed locally. Save older .doc files as .docx
        first.
      </p>
      <input
        aria-label="Image for OCR"
        multiple
        type="file"
        disabled={busy}
        accept=".pdf,.docx,image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setPages([]);
          bundle([]);
          go(0);
          pick(undefined);
          set('');
          review('');
          if (!/\.(pdf|docx|png|jpe?g|webp)$/i.test(f.name)) {
            say('Choose PDF, DOCX or a supported image.');
            return;
          }
          if (f.size > 15000000) {
            say('Maximum 15 MB');
            return;
          }
          const group = Array.from(e.target.files ?? []);
          if (group.length > 1) {
            if (
              group.length > 8 ||
              group.some((x) => !x.name.toLowerCase().endsWith('.pdf')) ||
              group.reduce((a, x) => a + x.size, 0) > 15000000
            ) {
              say('Choose up to eight PDFs totalling 15 MB.');
              return;
            }
            bundle(group);
          }
          pick(f);
          setForce(false);
          if (!/\.(pdf|docx)$/i.test(f.name)) set(URL.createObjectURL(f));
          review('');
          say('');
        }}
      />
      {batch.length > 1 && (
        <div>
          <p>
            Batch of {batch.length} PDFs · up to 20 scanned pages. ZIP contains
            unreviewed text. Check every letter before use.
          </p>
          <select
            aria-label="Batch font"
            value={font}
            onChange={(e) => choose(e.target.value)}
          >
            <KrutiOptions value={font} />
            {['Mangal', 'Nirmala UI', 'Hind', 'Noto Sans Devanagari'].map(
              (f) => (
                <option key={f}>{f}</option>
              ),
            )}
          </select>
          {isKruti(font) && <KrutiImport choose={choose} />}
        </div>
      )}
      {src && <img src={src} style={{ maxHeight: 160 }} alt="Selected page" />}
      {pdf && (
        <label>
          <input
            type="checkbox"
            disabled={busy}
            checked={force}
            onChange={(e) => setForce(e.target.checked)}
          />{' '}
          Force OCR on every page if embedded text is garbled or incomplete
        </label>
      )}
      <select
        hidden={docx}
        aria-label="OCR language"
        disabled={busy}
        value={lang}
        onChange={(e) => language(e.target.value)}
      >
        <option value="hin">Hindi</option>
        <option value="hin+eng">Hindi + English</option>
        <option value="eng">English</option>
      </select>
      {!docx && (
        <label>
          <input
            type="checkbox"
            checked={preprocess}
            disabled={busy}
            onChange={(e) => adjust(e.target.checked)}
          />{' '}
          Enhance scan · contrast, speck cleanup and automatic deskew
        </label>
      )}
      <button disabled={busy || !file} onClick={scan}>
        {batch.length > 1
          ? 'Read PDFs and download ZIP'
          : pdf
            ? 'Read PDF'
            : docx
              ? 'Read Word'
              : 'Read image'}
      </button>
      {busy && (
        <button
          onClick={() => {
            ticket.current++;
            void worker.current?.terminate();
            worker.current = null;
            run(false);
            say('Cancelled');
          }}
        >
          Cancel
        </button>
      )}
      <p role="status">{status}</p>
      {result && !busy && (
        <>
          {pages.length > 0 && (
            <button onClick={() => dialog.current?.showModal()}>
              Compare scan and text
            </button>
          )}
          <dialog
            ref={dialog}
            className="compareScan"
            aria-label="Compare scan and text"
          >
            <button onClick={() => dialog.current?.close()}>Done</button>
            <select
              aria-label="Scanned page"
              value={page}
              onChange={(e) => go(+e.target.value)}
            >
              {pages.map((_, i) => (
                <option key={i} value={i}>
                  Scan {i + 1}
                </option>
              ))}
            </select>
            <div className="reviewColumns">
              <div>
                {pages[page] && <img src={pages[page]} alt="Original scan" />}
              </div>
              <div>
                <textarea
                  aria-label="Correct text"
                  value={result}
                  onChange={(e) => review(e.target.value)}
                />
                <details open>
                  <summary>
                    Original OCR confidence · {confidence[page]?.length ?? 0}{' '}
                    words
                  </summary>
                  <p>
                    Red under 60 · Yellow 60–84 · Green 85+. Click to locate a
                    word. Verify numbers even when green.
                  </p>
                  {confidence[page]?.map(({ text, score }, i) => (
                    <button
                      key={i}
                      title={score + '%'}
                      style={{
                        color: '#182b29',
                        background:
                          score < 60
                            ? '#ffc6c4'
                            : score < 85
                              ? '#ffe49c'
                              : '#b2ecd7',
                        padding: 3,
                        margin: 1,
                      }}
                      onClick={() => {
                        const area = dialog.current?.querySelector('textarea');
                        const start = result.indexOf(text);
                        if (area && start >= 0) {
                          area.focus();
                          area.setSelectionRange(start, start + text.length);
                        }
                      }}
                    >
                      {text} <small style={{ color: '#253533' }}>{score}</small>
                    </button>
                  ))}
                </details>
                {warnings}
              </div>
            </div>
          </dialog>
          {flags.length > 0 && (
            <details open>
              <summary>Review checks ({flags.length})</summary>
              {warnings}
            </details>
          )}
          <label>
            <input
              type="checkbox"
              checked={office}
              onChange={(e) => layout(e.target.checked)}
            />{' '}
            Office letter layout · join wrapped lines, center heading and align
            closing in Word
          </label>
        </>
      )}
      <textarea
        rows={10}
        disabled={busy}
        aria-label="Recognized text"
        value={result}
        onChange={(e) => review(e.target.value)}
      />
      <button disabled={!result || busy} onClick={() => insert(result)}>
        Insert recognized text
      </button>
      {result && (
        <>
          <label>
            Download font
            <select value={font} onChange={(e) => choose(e.target.value)}>
              <optgroup label="Kruti Dev">
                <KrutiOptions value={font} />
              </optgroup>
              <optgroup label="Unicode">
                {['Mangal', 'Nirmala UI', 'Hind', 'Noto Sans Devanagari'].map(
                  (f) => (
                    <option key={f}>{f}</option>
                  ),
                )}
              </optgroup>
            </select>
          </label>
          <p>
            Writer keeps editable Unicode. Install the selected font in Word.
            Kruti Dev applies only to Hindi. Scans do not reproduce signatures
            or original layout.
          </p>
          {isKruti(font) && (
            <>
              <KrutiImport choose={choose} />
              <details>
                <summary>Kruti Dev codes</summary>
                <textarea
                  aria-label="Legacy output"
                  readOnly
                  value={unicodeToKrutiDev(result).text}
                />
              </details>
            </>
          )}
          <button
            disabled={busy}
            onClick={async () => {
              try {
                const doc = createDoc('Letter', result);
                const legacy = isKruti(font);
                doc.format.font = legacy ? 'Arial' : font;
                download(
                  await word(doc, legacy, office, font),
                  'Letter-' + font + '.docx',
                );
              } catch (err) {
                say(String(err));
              }
            }}
          >
            Download Word
          </button>
          <button
            disabled={busy}
            onClick={() =>
              download(
                new Blob([result], { type: 'text/plain;charset=utf-8' }),
                'Letter-Unicode.txt',
              )
            }
          >
            Unicode TXT
          </button>
        </>
      )}
    </div>
  );
}
