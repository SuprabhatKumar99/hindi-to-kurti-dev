export async function pdf(root: HTMLElement, title: string, margin: number) {
  const [{ default: capture }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);
  await document.fonts.ready;
  const sheet = root.cloneNode(true) as HTMLElement;
  const pad = margin * 25.4;
  const width = Math.floor(((210 - pad) * 96) / 25.4 - margin * 96);
  Object.assign(sheet.style, {
    width: width + 'px',
    position: 'absolute',
    left: '-12000px',
    top: '0',
    background: '#fff',
    padding: '0',
    border: 'none',
    minHeight: '0',
    boxShadow: 'none',
    borderRadius: '0',
  });
  sheet.classList.add('printCopy');
  sheet
    .querySelectorAll('[contenteditable]')
    .forEach((el) => el.removeAttribute('contenteditable'));
  document.body.appendChild(sheet);
  try {
    await Promise.all(
      [...sheet.querySelectorAll('img')].map((i) => i.decode()),
    );
    const faces = await Promise.all(
      ['Mukta', 'Hind', 'Khand'].map(async (font) => {
        const res = await fetch(
          new URL(
            'fonts/' + font.toLowerCase() + '-' + font + '-Regular.ttf',
            document.baseURI,
          ),
        );
        if (!res.ok) throw Error('Missing font ' + font);
        const blob = await res.blob();
        const url = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
        return '@font-face{font-family:' + font + ';src:url("' + url + '")}';
      }),
    );
    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const height = Math.floor(((297 - 2 * pad) * width) / (210 - 2 * pad));
    const start = sheet.getBoundingClientRect().top;
    const ends: number[] = [];
    const range = document.createRange();
    for (const el of sheet.querySelectorAll('p,h1,h2,img,tr')) {
      if (el.closest('tr') && el.tagName !== 'TR') continue;
      range.selectNodeContents(el);
      for (const r of range.getClientRects())
        ends.push(Math.ceil(r.bottom - start + 2));
      ends.push(Math.ceil(el.getBoundingClientRect().bottom - start));
    }
    let y = 0;
    while (y < sheet.scrollHeight) {
      const limit = Math.min(sheet.scrollHeight, y + height);
      const cut =
        limit === sheet.scrollHeight
          ? limit
          : Math.max(
              0,
              ...ends.filter((v) => v <= limit && v > y + height * 0.55),
            ) || limit;
      const canvas = await capture(sheet, {
        ignoreElements: (e) =>
          e.tagName === 'LINK' || e.id === 'root' || e.tagName === 'SCRIPT',
        onclone: async (d) => {
          const style = d.createElement('style');
          style.textContent =
            faces.join('') +
            'body{margin:0}*{box-sizing:border-box}.paper{overflow-wrap:anywhere}.paper p{margin:0 0 .25em}.paper h1,.paper h2{line-height:1.35;margin:0 0 .5em;font-size:1.7em}.paper h2{font-size:1.35em}.paper table{width:100%;table-layout:fixed;border-collapse:collapse;margin:10px 0}.paper th,.paper td{border:1px solid #64748b;padding:5px;vertical-align:top}.paper th{background:#edf5f2}.paper img{max-width:100%;height:auto;max-height:650px;display:block}.paper ul,.paper ol{margin:0;padding-left:1.6em}.paper pre{white-space:pre-wrap}';
          d.head.appendChild(style);
          await Promise.all(
            ['Mukta', 'Hind', 'Khand'].map((font) =>
              d.fonts.load('20px ' + font),
            ),
          );
          await d.fonts.ready;
        },
        scale: 2,
        y,
        height: cut - y,
        width,
        logging: false,
        backgroundColor: '#ffffff',
      });
      if (y) doc.addPage();
      doc.addImage(
        canvas,
        'PNG',
        pad,
        pad,
        210 - 2 * pad,
        ((cut - y) * (210 - 2 * pad)) / width,
      );
      y = cut;
    }
    doc.save(title + '.pdf');
  } finally {
    sheet.remove();
  }
}
