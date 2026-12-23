import { Assistant } from '../intelligent-typing/Assistant';
import { Review } from '../spellcheck/Review';
import { autoCorrect, type Mode as SpellMode } from '../spellcheck/engine';
import { createDoc } from '../documents/model';
import { save } from '../documents/storage';
import { word, download } from '../documents/export';
import { Keyboard } from '../keyboard/Keyboard';
import { editSelection } from '../keyboard/keys';
import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Undo2,
  Redo2,
  Trash2,
  Maximize,
  Minimize,
  Download,
} from 'lucide-react';
import { useHistory } from '../../hooks/useHistory';
import { samples, modes } from '../../lib/demo';
import type { Mode } from '../../types';
import { Tool } from '../../components/ui/Tool';
import { unicodeToKrutiDev, krutiDevToUnicode } from '../converter/engine';

import { Panel } from '../../components/editor/Panel';
export function Workspace({
  routeMode,
  title,
}: {
  routeMode?: Mode;
  title: string;
}) {
  const [stored] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ht-workspace') ?? 'null');
    } catch {
      return null;
    }
  });
  const [mode, setMode] = useState<Mode>(stored?.mode ?? 'phonetic');
  const edited = useRef<Record<string, boolean>>(
    stored?.edited ??
      Object.fromEntries(
        Object.entries(samples).map(([k, v]) => [
          k,
          !!stored?.values && stored.values[k] !== v,
        ]),
      ),
  );
  const history = useHistory<typeof samples>({ ...samples, ...stored?.values });
  const [size, setSize] = useState(24);
  const [full, setFull] = useState(false);
  const [split, setSplit] = useState(50);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    try {
      localStorage.setItem(
        'ht-workspace',
        JSON.stringify({
          values: history.value,
          edited: edited.current,
          mode,
          title,
        }),
      );
    } catch {
      setNotice('Draft not saved. Export before closing.');
    }
  }, [mode, title, history.value]);
  const [font, setFont] = useState(false);
  const sourceRef = useRef<HTMLTextAreaElement>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const activeMode = routeMode ?? mode;
  const [spellMode, setSpellMode] = useState<SpellMode>('suggestions');
  const source = history.value[activeMode];
  const [phonetic, setPhonetic] = useState(samples.phonetic);

  const reverse = useMemo(
    () => (activeMode === 'kruti' ? krutiDevToUnicode(source) : null),
    [activeMode, source],
  );
  const unicode =
    activeMode === 'unicode'
      ? source
      : activeMode === 'kruti'
        ? reverse!.text
        : phonetic;
  const result = useMemo(
    () => reverse ?? unicodeToKrutiDev(unicode),
    [reverse, unicode],
  );
  const encoded = activeMode === 'kruti' ? source : result.text;
  const previewRuns =
    activeMode === 'kruti'
      ? source.split(/(\[\[[\s\S]*?\]\])/u).map((text) => ({
          text:
            text.startsWith('[[') && text.endsWith(']]')
              ? text.slice(2, -2)
              : text,
          font:
            text.startsWith('[[') && text.endsWith(']]') ? 'plain' : 'kruti',
        }))
      : result.runs;
  const importFont = async (file: File) => {
    try {
      if (file.size > 10000000) throw Error('Font too large');
      const face = await new FontFace(
        'KrutiImported',
        await file.arrayBuffer(),
      ).load();
      document.fonts.add(face);
      setFont(true);
      setImported(true);
      setNotice('Font loaded; verify it is Kruti Dev 010.');
    } catch {
      setNotice('Unable to load font file.');
    }
  };
  const [imported, setImported] = useState(false);
  useEffect(() => {
    let active = true;
    if ('fonts' in document) {
      const face = new FontFace(
        'KrutiLocal',
        'local("Kruti Dev 010"), local("Kruti Dev 010 Regular")',
      );
      face
        .load()
        .then((f) => {
          if (active) {
            document.fonts.add(f);
            setFont(true);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false);
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, []);
  const edit = (value: string) => {
    edited.current[activeMode] = true;
    history.change({ ...history.value, [activeMode]: value });
  };
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice('Copied to clipboard');
    } catch {
      setNotice('Clipboard unavailable. Select and copy the text manually.');
    }
  };
  return (
    <div className={'workspace ' + (full ? 'fullscreen' : '')}>
      <div className="workspace-heading">
        <div>
          <div className="eyebrow">PERSONAL WORKSPACE / QUICK TYPING</div>
          <h1>Typing workspace</h1>
          <p>Write in your preferred input mode.</p>
        </div>
        <div>
          <Tool
            onClick={() => {
              void save({
                ...createDoc(title || 'Untitled document', unicode),
                mode: activeMode,
                legacy: activeMode === 'kruti' ? source : undefined,
              })
                .then(() => setNotice('Saved in My Documents'))
                .catch((e) => setNotice(String(e)));
            }}
          >
            Save as document
          </Tool>
          <Tool
            onClick={() => {
              try {
                sessionStorage.setItem('writer-incoming', unicode);
                window.location.hash = '/studio';
              } catch {
                setNotice('Session storage unavailable');
              }
            }}
          >
            Open in Hindi Writer
          </Tool>
          <Tool
            onClick={() => {
              void word(createDoc(title, unicode), false)
                .then((b) => download(b, (title || 'HindiType') + '.docx'))
                .catch((e) => setNotice(String(e)));
            }}
          >
            <Download size={16} /> Unicode Word
          </Tool>
        </div>
      </div>
      <div className="banner">
        {activeMode === 'phonetic'
          ? 'Offline phonetic suggestions · review uncertain words.'
          : 'Live conversion · Reverse mode: wrap literal English, URLs and email in [[...]].'}
      </div>
      <div className="modes" role="group" aria-label="Input mode">
        {(Object.keys(modes) as Mode[]).map((m) => (
          <button
            key={m}
            disabled={!!routeMode && routeMode !== m}
            aria-pressed={activeMode === m}
            onClick={() => {
              setMode(m);
              setNotice('');
            }}
          >
            {modes[m]}
          </button>
        ))}
      </div>
      <div className="toolbar">
        <Tool
          aria-label="Undo"
          disabled={!history.canUndo}
          onClick={history.undo}
        >
          <Undo2 size={17} />
        </Tool>
        <Tool
          aria-label="Redo"
          disabled={!history.canRedo}
          onClick={history.redo}
        >
          <Redo2 size={17} />
        </Tool>
        <Tool onClick={() => edit('')}>
          <Trash2 size={16} /> Clear
        </Tool>
        <span className="separator" />
        <label>
          Font size{' '}
          <select
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
          >
            {[16, 20, 24, 28, 32, 40].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="resize">
          Panel width{' '}
          <input
            aria-label="Panel width"
            type="range"
            min="30"
            max="70"
            value={split}
            onChange={(e) => setSplit(+e.target.value)}
          />
        </label>
        <Tool
          aria-label={full ? 'Exit full screen' : 'Full screen'}
          onClick={() => setFull(!full)}
        >
          {full ? <Minimize size={17} /> : <Maximize size={17} />}
        </Tool>
      </div>
      <Review
        text={activeMode === 'phonetic' ? source : unicode}
        replace={edit}
        mode={spellMode}
        setMode={setSpellMode}
        editable={activeMode !== 'kruti'}
      />
      <div
        className="editor-grid"
        style={{
          gridTemplateColumns: `minmax(0,${split}fr) minmax(0,${100 - split}fr)`,
        }}
      >
        <Panel
          title="Source editor"
          detail={modes[activeMode]}
          value={source}
          copy={copy}
        >
          <Assistant
            key={activeMode}
            kind={activeMode}
            value={source}
            change={edit}
            size={size}
            undo={history.undo}
            redo={history.redo}
            onPreview={setPhonetic}
            spellMode={spellMode}
            editorRef={sourceRef}
            directKey={(e) => {
              if (
                activeMode === 'unicode' &&
                spellMode === 'automatic' &&
                !e.nativeEvent.isComposing &&
                [' ', 'Enter', '।', ',', '.'].includes(e.key) &&
                e.currentTarget.selectionStart === e.currentTarget.selectionEnd
              ) {
                const pos = e.currentTarget.selectionStart;
                const prefix = source.slice(0, pos);
                const match = prefix.match(/[\p{Script=Devanagari}]+$/u);
                if (
                  match &&
                  (!prefix.slice(0, -match[0].length) ||
                    /\s$/u.test(prefix.slice(0, -match[0].length))) &&
                  (!source.slice(pos) || /^\s/u.test(source.slice(pos)))
                ) {
                  let personal: string[] = [];
                  try {
                    personal = JSON.parse(
                      localStorage.getItem('hinditype-spelling') ?? '[]',
                    );
                  } catch {
                    /* unavailable */
                  }
                  const fixed = autoCorrect(
                    match[0],
                    Array.isArray(personal) ? personal : [],
                  ).text;
                  if (fixed !== match[0] && !prefix.includes('[[')) {
                    e.preventDefault();
                    const sep = e.key === 'Enter' ? '\n' : e.key;
                    const next =
                      prefix.slice(0, -match[0].length) +
                      fixed +
                      sep +
                      source.slice(pos);
                    edit(next);
                    setNotice(
                      'Corrected ' +
                        match[0] +
                        ' → ' +
                        fixed +
                        ' · Undo available',
                    );
                    requestAnimationFrame(() =>
                      sourceRef.current?.setSelectionRange(
                        pos - match[0].length + fixed.length + sep.length,
                        pos - match[0].length + fixed.length + sep.length,
                      ),
                    );
                    return;
                  }
                }
              }
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                if (e.shiftKey) history.redo();
                else history.undo();
              }
            }}
          />
        </Panel>
        <Panel
          title="Unicode Hindi"
          detail={
            activeMode === 'unicode' ? 'Direct input' : 'Converted output'
          }
          value={unicode}
          copy={copy}
        >
          <textarea
            aria-label="Unicode output"
            readOnly={activeMode !== 'phonetic'}
            onChange={(e) => {
              if (activeMode === 'phonetic') edit(e.target.value);
            }}
            value={unicode}
            placeholder="Conversion available in a later phase"
            style={{ fontSize: size }}
          />
        </Panel>
        <Panel
          title="Kruti Dev encoded"
          detail={
            activeMode === 'kruti' ? 'Direct legacy input' : 'Converted output'
          }
          value={encoded}
          copy={copy}
        >
          <textarea
            aria-label="Encoded output"
            readOnly
            value={encoded}
            placeholder="Conversion available in a later phase"
            style={{ fontSize: size, fontFamily: 'monospace' }}
          />
        </Panel>
        <Panel
          title="Kruti Dev preview"
          detail={font ? 'Kruti Dev font loaded' : 'Required font unavailable'}
          value={encoded}
          copy={copy}
        >
          <label>
            Import your Kruti Dev 010 font{' '}
            <input
              type="file"
              accept=".ttf,.otf,.woff,.woff2"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void importFont(file);
              }}
            />
          </label>
          <div className="preview" style={{ fontSize: size }}>
            {font
              ? previewRuns.map((run, i) => (
                  <span
                    key={i}
                    style={{
                      fontFamily:
                        run.font === 'kruti'
                          ? imported
                            ? 'KrutiImported'
                            : 'KrutiLocal'
                          : undefined,
                    }}
                  >
                    {run.text}
                  </span>
                ))
              : 'Install or import Kruti Dev 010 to see the rendered preview.'}
          </div>
        </Panel>
      </div>
      {activeMode === 'kruti' && (
        <>
          <button
            className="tool"
            aria-expanded={keyboardOpen}
            onClick={() => setKeyboardOpen(!keyboardOpen)}
          >
            Kruti Dev keyboard
          </button>
          {keyboardOpen && (
            <Keyboard
              fontFamily={
                font ? (imported ? 'KrutiImported' : 'KrutiLocal') : undefined
              }
              insert={(key) => {
                const el = sourceRef.current;
                if (!el) return;
                const next = editSelection(
                  source,
                  el.selectionStart,
                  el.selectionEnd,
                  key,
                );
                edit(next.text);
                requestAnimationFrame(() => {
                  el.focus();
                  el.setSelectionRange(next.cursor, next.cursor);
                });
              }}
            />
          )}
        </>
      )}
      <div className="banner" role="status">
        {result &&
          [
            ...result.warnings,
            ...result.ambiguousConversions,
            ...result.unsupportedCharacters.map((c) => `Unverified: ${c}`),
          ].join(' · ')}
        <p>
          Word: paste encoded Hindi as plain text, select it and apply Kruti Dev
          010. Apply a normal font to English runs separately.
        </p>
      </div>
      <footer className="editor-footer">
        <span>
          {source.trim() ? source.trim().split(/\s+/u).length : 0} words ·{' '}
          {Array.from(source).length} characters (code points)
        </span>
        <span role="status">
          {notice || 'Local session · No network requests'}
        </span>
      </footer>
    </div>
  );
}
