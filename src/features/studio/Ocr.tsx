import { fromPdf, fromWord } from './readOffice';
import { unicodeToKrutiDev } from '../converter/engine';
import { createDoc } from '../documents/model';
import { word, download } from '../documents/export';
import { useState, useRef, useEffect } from 'react';
import type { Worker } from 'tesseract.js';
export function Ocr({ insert }: { insert: (text: string) => void }) {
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
    say('Starting offline OCR…');
    try {
      if (!file) return;
      let stage = '';
      const progress = (msg: string) => {
        if (id !== ticket.current) throw Error('Cancelled');
        stage = msg;
        if (msg) say(msg);
      };
      const recognize = async (canvas: HTMLCanvasElement) => {
        progress(stage);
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
        return (await worker.current.recognize(canvas)).data.text;
      };
      let value = '';
      if (docx) value = await fromWord(file);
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
  return (
    <div className="officeImport">
      <p>
        PDF (20 pages), Word (.docx body text), JPG, PNG or WebP · 15 MB.
        Processed locally. Save older .doc files as .docx first.
      </p>
      <input
        aria-label="Image for OCR"
        type="file"
        disabled={busy}
        accept=".pdf,.docx,image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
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
          pick(f);
          setForce(false);
          if (!/\.(pdf|docx)$/i.test(f.name)) set(URL.createObjectURL(f));
          review('');
          say('');
        }}
      />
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
      <button disabled={busy || !file} onClick={scan}>
        {pdf ? 'Read PDF' : docx ? 'Read Word' : 'Read image'}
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
                <option>Kruti Dev 010</option>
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
          {font === 'Kruti Dev 010' && (
            <details>
              <summary>Kruti Dev codes</summary>
              <textarea
                aria-label="Legacy output"
                readOnly
                value={unicodeToKrutiDev(result).text}
              />
            </details>
          )}
          <button
            disabled={busy}
            onClick={async () => {
              try {
                const doc = createDoc('Letter', result);
                const legacy = font === 'Kruti Dev 010';
                doc.format.font = legacy ? 'Arial' : font;
                download(await word(doc, legacy), 'Letter-' + font + '.docx');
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
