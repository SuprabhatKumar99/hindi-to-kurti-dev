import { isKruti } from '../../lib/kruti';
import { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import type { Office } from './office';
export function ProofPages({
  office: o,
  ed,
  margin,
  size,
  font,
  line,
  close,
}: {
  office: Office;
  ed: Editor;
  margin: number;
  size: number;
  font: string;
  line: number;
  close: () => void;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);
  const width = ((o.landscape ? 297 : 210) * 96) / 25.4,
    height = ((o.landscape ? 210 : 297) * 96) / 25.4;
  const pad = 96 * margin,
    w = width - 2 * pad,
    h = height - 2 * pad;
  useEffect(() => {
    const mountNode = mount.current!;
    let live = true;
    async function render() {
      await document.fonts.ready;
      if (!live) return;
      const content = ed.view.dom.cloneNode(true) as HTMLElement;
      content.removeAttribute('contenteditable');
      content
        .querySelectorAll('.inlineHint,.ProseMirror-trailingBreak')
        .forEach((e) => e.remove());
      Object.assign(content.style, {
        fontFamily: isKruti(font) ? 'Mukta' : font,
        fontSize: size + 'px',
        lineHeight: String(line),
        width: w + 'px',
        columnWidth: w + 'px',
        columnGap: '48px',
        columnFill: 'auto',
        height: h + 'px',
        minHeight: 0,
        padding: 0,
        outline: 'none',
        color: '#111',
        background: 'white',
        tabSize: String(o.tab),
      });
      content
        .querySelectorAll('p')
        .forEach((p) => (p.style.textIndent = o.indent + 'px'));
      content.querySelectorAll('img').forEach((img) => {
        img.style.maxWidth = '100%';
        img.style.maxHeight = h + 'px';
        img.style.objectFit = 'contain';
      });
      mountNode.replaceChildren(content);
      await Promise.allSettled(
        [...content.querySelectorAll('img')].map((i) => i.decode()),
      );
      if (!live) return;
      const total = Math.max(
        1,
        Math.round((content.scrollWidth + 48) / (w + 48)),
      );
      if (total > 60) {
        mountNode.textContent =
          'Proof limited to 60 pages. Please use the standard Print / PDF command.';
        return;
      }
      const frag = document.createDocumentFragment();
      for (let i = 0; i < total; i++) {
        const sheet = document.createElement('section');
        sheet.className = 'proofPage';
        Object.assign(sheet.style, {
          width: width + 'px',
          height: height + 'px',
          padding: pad + 'px',
        });
        function label(cls: string, s: string) {
          const el = document.createElement('div');
          el.className = cls;
          el.textContent = s;
          sheet.appendChild(el);
        }
        label('proofHeader', o.header);
        label(
          'proofFooter',
          o.footer + (o.numbered ? '   ' + (i + 1) + ' / ' + total : ''),
        );
        const clip = document.createElement('div');
        Object.assign(clip.style, {
          overflow: 'hidden',
          height: h + 'px',
          width: w + 'px',
        });
        const copy = content.cloneNode(true) as HTMLElement;
        copy.style.transform = 'translateX(-' + i * (w + 48) + 'px)';
        clip.appendChild(copy);
        sheet.appendChild(clip);
        label('proofMark', o.watermark);
        frag.appendChild(sheet);
      }
      mountNode.replaceChildren(frag);
      setCount(total);
    }
    void render();
    return () => {
      live = false;
    };
  }, [ed, o, font, size, line, margin, pad, h, w, height, width]);
  return (
    <div className="proofView" role="region" aria-label="Page proof">
      <div className="officeRow">
        <button onClick={close}>Back to editing</button>
        <strong>{count} pages · A4</strong>
        <button disabled={!count} onClick={() => window.print()}>
          Print pages / Save PDF
        </button>
      </div>
      <div ref={mount} className="proofSheets" />
    </div>
  );
}
