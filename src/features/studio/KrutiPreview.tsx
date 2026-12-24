import { useEffect, useState } from 'react';
import { unicodeToKrutiDev } from '../converter/engine';
export function KrutiPreview({ text, size }: { text: string; size: number }) {
  const [ready, set] = useState(false);
  const [error, report] = useState('');
  useEffect(() => {
    if (!document.fonts) return;
    const face = new FontFace(
      'WriterLocal',
      'local("Kruti Dev 010"), local("Kruti Dev 010 Regular")',
    );
    let live = true;
    void face
      .load()
      .then((f) => {
        if (live) {
          document.fonts.add(f);
          set(true);
        }
      })
      .catch(() => {});
    return () => {
      live = false;
      document.fonts.delete(face);
    };
  }, []);
  const [imported, choose] = useState<FontFace>();
  useEffect(
    () => () => {
      if (imported) document.fonts.delete(imported);
    },
    [imported],
  );
  return (
    <section
      style={{
        padding: '10px 14px',
        border: '1px solid #72998b',
        borderRadius: 10,
        marginBottom: 10,
      }}
    >
      <strong>Kruti Dev 010 · Word export</strong>
      <p>
        Type in Unicode below. Word converts Hindi to Kruti Dev 010 and keeps
        English in Arial. PDF and print use Unicode.
      </p>
      {ready || imported ? (
        <div
          aria-label="Kruti Dev preview"
          style={{
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            maxHeight: 165,
            overflow: 'auto',
            fontSize: size,
          }}
        >
          {text
            ? unicodeToKrutiDev(text).runs.map((r, i) => (
                <span
                  key={i}
                  style={{
                    fontFamily:
                      r.font === 'kruti'
                        ? imported
                          ? 'WriterImported'
                          : 'WriterLocal'
                        : 'Arial',
                  }}
                >
                  {r.text}
                </span>
              ))
            : 'Start typing to preview…'}
        </div>
      ) : (
        <label>
          Preview with your licensed Kruti Dev 010 font. Install it on the
          computer opening Word.
          <input
            style={{ maxWidth: '100%' }}
            type="file"
            accept=".ttf,.otf,.woff,.woff2"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                if (file.size > 10000000) throw Error();
                const face = await new FontFace(
                  'WriterImported',
                  await file.arrayBuffer(),
                ).load();
                document.fonts.add(face);
                choose(face);
                report('');
              } catch {
                report('Choose a valid Kruti Dev 010 font under 10 MB.');
              }
            }}
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
