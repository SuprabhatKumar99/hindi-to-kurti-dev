import { useState, useSyncExternalStore } from 'react';
import { bundled, defaultKruti, isKruti } from '../lib/kruti';
let names = bundled;
const listeners = new Set<() => void>();
const faces = new Map<string, FontFace>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
function snapshot() {
  return names;
}
export function KrutiOptions({ value }: { value: string }) {
  const list = useSyncExternalStore(subscribe, snapshot);
  return (
    <>
      {list.map((name) => (
        <option key={name}>{name}</option>
      ))}
      {isKruti(value) && !list.includes(value) && (
        <option value={value}>{value} · reimport</option>
      )}
    </>
  );
}
export function KrutiImport({ choose }: { choose: (name: string) => void }) {
  const [error, set] = useState('');
  return (
    <div className="krutiImport">
      <label>
        Import another Kruti Dev version
        <input
          type="file"
          accept=".ttf,.otf,.woff,.woff2"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            set('');
            const version =
              file.name.match(/(?:^|[^0-9])(\d{3})(?!\d)/)?.[1] ??
              window
                .prompt('Enter the three-digit Kruti Dev version, e.g. 012')
                ?.trim();
            if (!version) return;
            if (!/^\d{3}$/.test(version)) {
              set('Enter a three-digit version.');
              return;
            }
            const name = 'Kruti Dev ' + version;
            if (bundled.includes(name)) {
              choose(name);
              return;
            }
            try {
              if (file.size > 10000000) throw Error();
              const f = await new FontFace(
                JSON.stringify(name),
                await file.arrayBuffer(),
              ).load();
              document.fonts.add(f);
              const previous = faces.get(name);
              if (previous) document.fonts.delete(previous);
              faces.set(name, f);
              names = [...bundled, ...faces.keys()];
              listeners.forEach((cb) => cb());
              choose(name);
            } catch {
              set('Choose a valid font file up to 10 MB.');
            }
          }}
        />
      </label>
      <small>
        010 and 011 included. Other fonts stay in this tab until reload. Check
        compatibility with the 010 layout.
      </small>
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
export function useKruti() {
  const [font, choose] = useState(defaultKruti);
  const picker = (
    <div className="krutiPicker">
      <label>
        Preview font{' '}
        <select value={font} onChange={(e) => choose(e.target.value)}>
          <KrutiOptions value={font} />
        </select>
      </label>
      <KrutiImport choose={choose} />
    </div>
  );
  return { font, picker };
}
export function available(name: string) {
  return names.includes(name);
}
