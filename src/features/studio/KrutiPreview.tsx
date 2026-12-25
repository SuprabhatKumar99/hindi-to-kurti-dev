import { available, KrutiImport } from '../../components/KrutiFonts';
import { unicodeToKrutiDev } from '../converter/engine';
export function KrutiPreview({
  text,
  size,
  font,
  choose,
}: {
  text: string;
  size: number;
  font: string;
  choose: (f: string) => void;
}) {
  return (
    <section
      style={{
        padding: '10px 14px',
        border: '1px solid #72998b',
        borderRadius: 10,
        marginBottom: 10,
      }}
    >
      <strong>{font} · Word export</strong>
      <p>
        Write in Unicode. Word uses {font} for Hindi and Arial for English.
        Install {font} on the computer opening Word. PDF and print use Unicode.
      </p>
      <KrutiImport choose={choose} />
      {available(font) ? (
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
                      r.font === 'kruti' ? JSON.stringify(font) : 'Arial',
                  }}
                >
                  {r.text}
                </span>
              ))
            : 'Start typing to preview…'}
        </div>
      ) : (
        <p role="status">Import {font} again to preview this saved document.</p>
      )}
    </section>
  );
}
