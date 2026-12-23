import { useState, useRef, useEffect } from 'react';
import type { Worker } from 'tesseract.js';
export function Ocr({ insert }: { insert: (text: string) => void }) {
  const [src, set] = useState(''),
    [lang, language] = useState('hin'),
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
      const image = new Image();
      image.src = src;
      await image.decode();
      if (image.width * image.height > 24000000)
        throw Error('Choose an image under 24 megapixels');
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
            say(m.status + ' ' + Math.round(m.progress * 100) + '%');
        },
      });
      if (id !== ticket.current) {
        await w.terminate();
        return;
      }
      worker.current = w;
      const canvas = document.createElement('canvas');
      const scale = Math.min(2, 2600 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const { data } = await w.recognize(canvas);
      if (id === ticket.current) {
        review(data.text.trim());
        say(
          data.text.trim()
            ? 'Confidence ' +
                data.confidence +
                '% · Check the text before inserting.'
            : 'No text detected. Try a sharper image.',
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
    <div>
      <p>
        Choose a clear image of printed text. Processing stays on this device.
      </p>
      <input
        aria-label="Image for OCR"
        type="file"
        disabled={busy}
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          if (f.size > 15000000) {
            say('Maximum 15 MB');
            return;
          }
          set(URL.createObjectURL(f));
          review('');
          say('');
        }}
      />
      {src && <img src={src} style={{ maxHeight: 160 }} alt="Selected page" />}
      <select
        aria-label="OCR language"
        disabled={busy}
        value={lang}
        onChange={(e) => language(e.target.value)}
      >
        <option value="hin">Hindi</option>
        <option value="hin+eng">Hindi + English</option>
        <option value="eng">English</option>
      </select>
      <button disabled={busy || !src} onClick={scan}>
        Read image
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
        rows={5}
        aria-label="Recognized text"
        value={result}
        onChange={(e) => review(e.target.value)}
      />
      <button disabled={!result || busy} onClick={() => insert(result)}>
        Insert recognized text
      </button>
    </div>
  );
}
