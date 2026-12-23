import type { Editor } from '@tiptap/react';
import { Extension } from '@tiptap/core';
import { useRef } from 'react';
export const Size = Extension.create({
  name: 'size',
  addGlobalAttributes() {
    return [
      {
        types: ['textStyle'],
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (e) =>
              /^\d{1,2}px$/.test(e.style.fontSize) ? e.style.fontSize : null,
            renderHTML: (a) =>
              a.fontSize ? { style: 'font-size:' + a.fontSize } : {},
          },
        },
      },
    ];
  },
});
export function Layout({
  ed,
  margin,
  change,
  error,
}: {
  ed: Editor;
  margin: number;
  change: (n: number) => void;
  error: (s: string) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const c = () => ed.chain().focus();
  return (
    <details className="layoutMenu">
      <summary>Page layout · Tables · Images · Selection</summary>
      <div className="toolbar">
        <label>
          A4 margin{' '}
          <select value={margin} onChange={(e) => change(+e.target.value)}>
            {[0.5, 0.75, 1, 1.25, 1.5].map((n) => (
              <option key={n} value={n}>
                {n} in
              </option>
            ))}
          </select>
        </label>
        <select
          aria-label="Selection font"
          value=""
          onChange={(e) => c().setFontFamily(e.target.value).run()}
        >
          <option value="">Selection font</option>
          {['Mukta', 'Hind', 'Khand'].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <select
          aria-label="Selection size"
          value=""
          onChange={(e) =>
            c()
              .setMark('textStyle', { fontSize: e.target.value + 'px' })
              .run()
          }
        >
          <option value="">Selection size</option>
          {[14, 16, 18, 20, 24, 28, 32, 40, 48].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <button onClick={() => c().unsetAllMarks().run()}>Clear styling</button>
        <button
          onClick={() =>
            c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        >
          Insert table
        </button>
        {ed.isActive('table') && (
          <>
            <button onClick={() => c().addRowAfter().run()}>+ Row</button>
            <button onClick={() => c().addColumnAfter().run()}>+ Column</button>
            <button onClick={() => c().deleteRow().run()}>Remove row</button>
            <button onClick={() => c().deleteColumn().run()}>
              Remove column
            </button>
            <button
              onClick={() => {
                if (confirm('Remove table?')) c().deleteTable().run();
              }}
            >
              Remove table
            </button>
          </>
        )}
        <button onClick={() => file.current?.click()}>Insert image</button>
        <input
          hidden
          ref={file}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            e.target.value = '';
            try {
              if (f.size > 15000000) throw Error('Choose an image under 15 MB');
              const bitmap = await createImageBitmap(f),
                canvas = document.createElement('canvas'),
                scale = Math.min(
                  1,
                  1000 / Math.max(bitmap.width, bitmap.height),
                );
              canvas.width = Math.max(1, bitmap.width * scale);
              canvas.height = Math.max(1, bitmap.height * scale);
              const ctx = canvas.getContext('2d')!;
              ctx.fillStyle = 'white';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
              bitmap.close();
              c()
                .setImage({
                  src: canvas.toDataURL('image/jpeg', 0.82),
                  alt: f.name,
                })
                .run();
            } catch (err) {
              error(String(err));
            }
          }}
        />
      </div>
    </details>
  );
}
