import { feedback, saveFeedback } from './feedback';
import { useState, useEffect } from 'react';
import { categories, writingMode, enabledModel } from './domains';
import { readUsage, settings, saveSettings } from './preferences';
export function Coach({ refresh }: { refresh: () => void }) {
  const [category, change] = useState(writingMode),
    [smart, toggle] = useState(enabledModel),
    [learn, set] = useState(settings().learning),
    [rows, show] = useState<string[]>([]);
  const [memory, load] = useState(feedback),
    [key, name] = useState(''),
    [value, edit] = useState(''),
    [msg, tell] = useState('');
  useEffect(() => {
    const sync = () => {
      load(feedback());
      change(writingMode());
      toggle(enabledModel());
      set(settings().learning);
    };
    window.addEventListener('ht-coach', sync);
    window.addEventListener('ht-profile-refresh', sync);
    return () => {
      window.removeEventListener('ht-coach', sync);
      window.removeEventListener('ht-profile-refresh', sync);
    };
  }, []);
  function publish() {
    window.dispatchEvent(new Event('ht-coach'));
    refresh();
  }
  return (
    <details className="coach">
      <summary>Typing assistant · {category}</summary>
      <div className="officeRow">
        <label>
          Writing category{' '}
          <select
            value={category}
            onChange={(e) => {
              change(e.target.value);
              localStorage.setItem('ht-domain', e.target.value);
              publish();
            }}
          >
            {Object.keys(categories).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={smart}
            onChange={(e) => {
              toggle(e.target.checked);
              localStorage.setItem(
                'ht-local-model',
                e.target.checked ? 'on' : 'off',
              );
              publish();
            }}
          />{' '}
          Local spelling model & context revisions
        </label>
        <label>
          <input
            type="checkbox"
            checked={learn}
            onChange={(e) => {
              set(e.target.checked);
              saveSettings({ ...settings(), learning: e.target.checked });
              window.dispatchEvent(new Event('ht-profile-refresh'));
              publish();
            }}
          />{' '}
          Learn choices
        </label>
        <button
          onClick={async () => {
            const v = await readUsage();
            show(
              Object.keys(v)
                .sort((a, b) => v[b].count - v[a].count)
                .slice(0, 25),
            );
          }}
        >
          Review frequent words
        </button>
      </div>
      {rows.length > 0 && <p>{rows.join(' · ')}</p>}
      <details>
        <summary>Shortcuts and rejected words</summary>
        <div className="officeRow">
          <input
            aria-label="Shortcut name"
            placeholder="/office"
            value={key}
            onChange={(e) => name(e.target.value)}
          />
          <input
            aria-label="Shortcut expansion"
            placeholder="Full phrase"
            value={value}
            onChange={(e) => edit(e.target.value)}
          />
          <button
            onClick={() => {
              try {
                saveFeedback({
                  ...memory,
                  shortcuts: {
                    ...memory.shortcuts,
                    [key.trim().toLowerCase()]: value,
                  },
                });
                name('');
                edit('');
                tell('Saved');
              } catch (e) {
                tell(String(e));
              }
            }}
          >
            Save shortcut
          </button>
          {msg}
        </div>
        {Object.entries(memory.shortcuts).map(([k, v]) => (
          <div key={k}>
            {k} → {v}{' '}
            <button
              onClick={() => {
                delete memory.shortcuts[k];
                saveFeedback(memory);
              }}
            >
              Remove shortcut
            </button>
          </div>
        ))}
        <p>
          Escape twice lowers a Roman word suggestion. Personal mappings stay
          first.
        </p>
        {Object.entries(memory.rejected).map(([k, n]) => (
          <span key={k}>
            {k} ×{n}{' '}
          </span>
        ))}
        <button onClick={() => saveFeedback({ ...memory, rejected: {} })}>
          Clear rejections
        </button>
      </details>
      <small>
        Use Settings to edit personal spellings and clear usage. Ctrl+Z undoes a
        correction.
      </small>
    </details>
  );
}
