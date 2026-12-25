import { krutiDevToUnicode } from '../converter/engine';
export async function fromWord(file: File) {
  const { unzipSync, strFromU8 } = await import('fflate');
  const path = 'word/document.xml';
  const xml = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (e) => e.name === path && e.originalSize < 8000000,
  })[path];
  if (!xml) throw Error('Invalid or oversized DOCX body. Save as DOCX or PDF.');
  const doc = new DOMParser().parseFromString(
    strFromU8(xml),
    'application/xml',
  );
  if (doc.querySelector('parsererror')) throw Error('Invalid Word XML');
  const all = (node: Document | Element, tag: string) =>
    Array.from(node.getElementsByTagNameNS('*', tag));
  return all(doc, 'p')
    .map((p) =>
      all(p, 'r')
        .filter((r) => r.closest('p') === p)
        .map((r) => {
          const f = all(r, 'rFonts')[0];
          const legacy =
            f &&
            Array.from(f.attributes).some((a) =>
              /kruti\s*dev\s*0?1[01]\b/i.test(a.value),
            );
          return Array.from(r.children)
            .map((c) => {
              if (c.localName === 'tab') return '\t';
              if (['br', 'cr'].includes(c.localName)) return '\n';
              if (c.localName !== 't') return '';
              const s = c.textContent || '';
              return legacy ? krutiDevToUnicode(s).text : s;
            })
            .join('');
        })
        .join(''),
    )
    .join('\n');
}
export async function fromPdf(
  file: File,
  force: boolean,
  scan: (canvas: HTMLCanvasElement) => Promise<string>,
  progress: (s: string) => void,
) {
  const pdf = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdf.GlobalWorkerOptions.workerSrc = (
    await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')
  ).default;
  const task = pdf.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    useWasm: false,
    maxImageSize: 32000000,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages > 20)
      throw Error('Split the PDF into sections of up to 20 pages.');
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      progress('Page ' + i + ' / ' + doc.numPages);
      const page = await doc.getPage(i);
      let s = '';
      if (!force) {
        const content = await page.getTextContent();
        s = content.items
          .map((t) => ('str' in t ? t.str + (t.hasEOL ? '\n' : '') : ''))
          .join('')
          .trim();
      }
      if (force || s.length < 30 || s.includes('�')) {
        const v = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({
          scale: 3900 / Math.max(v.width, v.height),
        });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        s = (await scan(canvas)).trim() || s;
        canvas.width = 0;
      }
      pages.push(s || '[Page ' + i + ' – no readable text]');
      page.cleanup();
    }
    return pages.join('\n\n');
  } finally {
    await task.destroy();
  }
}
