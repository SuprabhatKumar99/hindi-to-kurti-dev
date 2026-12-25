import { PhraseHint } from './PhraseHint';
import { reject } from './feedback';
import { revise } from '../transliteration/engine/smart';
import { Coach } from '../intelligent-typing/Coach';
import { writingMode } from '../intelligent-typing/domains';
import { expansion } from '../studio/tools';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
  type KeyboardEvent,
} from 'react';
import {
  settings,
  saveSettings,
  readUsage,
  writeUsage,
  customPhrases,
  savePhrases,
  restore,
  profile,
  type Usage,
} from './preferences';
import { repository } from '../transliteration/dictionary/repository';
import {
  compositionAt,
  candidates,
  transliterate,
} from '../transliteration/engine';
import { HighlightedEditor } from '../spellcheck/HighlightedEditor';
import { loadPersonal } from '../spellcheck/personal';
import { autoCorrect, type Mode } from '../spellcheck/engine';
import { unicodeToKrutiDev, krutiDevToUnicode } from '../converter/engine';
import { download } from '../documents/export';
import { rank } from './rank';
type Props = {
  value: string;
  change: (s: string) => void;
  size: number;
  undo: () => void;
  redo: () => void;
  onPreview: (s: string) => void;
  spellMode: Mode;
  kind: 'phonetic' | 'unicode' | 'kruti';
  editorRef: RefObject<HTMLTextAreaElement | null>;
  directKey: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
};
export function Assistant({
  value,
  change,
  size,
  undo,
  redo,
  onPreview,
  spellMode,
  kind,
  editorRef: ref,
  directKey,
}: Props) {
  const phon = kind === 'phonetic',
    legacy = kind === 'kruti';
  const [config, setConfig] = useState(settings),
    [custom, setCustom] = useState(customPhrases),
    [draft, setDraft] = useState(''),
    [editing, setEditing] = useState(-1);
  const [usage, setUsage] = useState<Usage>({}),
    [personal, setPersonal] = useState(repository.load),
    [spelling, setSpelling] = useState(loadPersonal);
  useEffect(() => {
    const sync = () => {
      setConfig(settings());
      setCustom(customPhrases());
      void readUsage()
        .then(setUsage)
        .catch(() => {});
    };
    window.addEventListener('ht-profile-refresh', sync);
    return () => window.removeEventListener('ht-profile-refresh', sync);
  }, []);
  const [cursor, setCursor] = useState(value.length),
    [selected, select] = useState(0),
    [paused, pause] = useState(false),
    [english, toggle] = useState(false),
    [ime, setIme] = useState(false);
  const [status, message] = useState(''),
    [failed, fail] = useState(false);
  const worker = useRef<Worker | null>(null),
    seq = useRef(0);
  const [answer, show] = useState<{ key: string; list: string[] }>({
    key: '',
    list: [],
  });
  useEffect(() => {
    const refresh = () => {
      setPersonal(repository.load());
      setSpelling(loadPersonal());
    };
    window.addEventListener('hinditype-dictionary', refresh);
    window.addEventListener('hinditype-spelling-change', refresh);
    void readUsage()
      .then(setUsage)
      .catch(() => message('Learning storage unavailable'));
    try {
      const w = new Worker(new URL('./language.worker.ts', import.meta.url), {
        type: 'module',
      });
      worker.current = w;
      w.onerror = () => fail(true);
      w.postMessage({ base: new URL('./', document.baseURI).href });
    } catch {
      fail(true);
    }
    return () => {
      worker.current?.terminate();
      window.removeEventListener('hinditype-dictionary', refresh);
      window.removeEventListener('hinditype-spelling-change', refresh);
    };
  }, []);
  const left = value.slice(0, cursor),
    right = value.slice(cursor);
  const [accepted, markAccepted] = useState<{
    value: string;
    pos: number;
  } | null>(null);
  const afterChoice = accepted?.value === value && accepted.pos === cursor;
  const blocked =
    paused ||
    ime ||
    left.lastIndexOf('[[') > left.lastIndexOf(']]') ||
    cursor > value.length;
  const comp =
    phon && !english && !blocked && !afterChoice
      ? compositionAt(value, cursor)
      : null;
  const raw = afterChoice
    ? ''
    : english
      ? (left
          .match(/(?:^|[\s(])[a-z]+$/i)?.[0]
          .trim()
          .replace('(', '') ?? '')
      : (comp?.word ??
        (phon
          ? ''
          : (left.match(legacy ? /\S+$/u : /[\p{Script=Devanagari}]+$/u)?.[0] ??
            '')));
  const start = comp?.start ?? cursor - raw.length,
    end = comp?.end ?? cursor;
  const decode = (s: string) => (legacy ? krutiDevToUnicode(s).text : s);
  const encode = (s: string) => (legacy ? unicodeToKrutiDev(s).text : s);
  const prefix = decode(raw),
    context =
      decode(value.slice(Math.max(0, start - 300), start))
        .split(/[।!?\n]/)
        .at(-1) ?? '';
  const enabled =
    !blocked &&
    (!!comp ||
      ((!right || /^\s/.test(right)) &&
        (!!prefix || ((afterChoice || /\s$/.test(left)) && !!context.trim()))));
  const composingRoman = !!comp;
  const base = comp ? candidates(raw, personal, context) : [];
  const [coach, bump] = useState(0);
  const key = JSON.stringify([
    coach,
    cursor,
    raw,
    context,
    enabled,
    config,
    custom,
    composingRoman,
    english,
  ]);
  useEffect(() => {
    const id = ++seq.current;
    if (!enabled) return;
    const q = {
      domain: writingMode(),
      english,
      prefix,
      context,
      config,
      custom,
      personal,
      usage,
      spelling,
      exact: composingRoman
        ? candidates(raw, personal, context).map((c) => c.text)
        : [],
    };
    const w = worker.current;
    if (!w || failed) {
      show({ key, list: rank([], {}, q) });
      return;
    }
    w.onmessage = ({ data }) => {
      if (data.error) fail(true);
      else if (data.id === seq.current) show({ key, list: data.list });
    };
    w.postMessage({ id, q });
  }, [
    key,
    enabled,
    prefix,
    context,
    config,
    custom,
    personal,
    usage,
    spelling,
    failed,
    raw,
    composingRoman,
    english,
  ]);
  const ranked =
    enabled && answer.key === key
      ? answer.list
      : enabled && !prefix
        ? rank(
            [],
            {},
            {
              english,
              prefix,
              context,
              config,
              custom,
              personal,
              usage,
              spelling,
              exact: [],
            },
          )
        : base.map((c) => c.text).slice(0, config.limit);
  const options = comp
    ? [
        ...new Set([
          ...base
            .filter((c) => c.source !== 'literal')
            .slice(0, 3)
            .map((c) => c.text),
          ...ranked.filter((w) => w !== raw),
          raw,
        ]),
      ].slice(0, config.limit)
    : ranked;
  const chosen = options[selected] ?? options[0];
  useEffect(() => {
    if (phon)
      onPreview(
        (composingRoman && chosen
          ? value.slice(0, start) + chosen + value.slice(end)
          : value
        ).replace(/\[\[([\s\S]*?)\]\]/gu, '$1'),
      );
  }, [phon, value, chosen, start, end, composingRoman, onPreview]);
  function learn(w: string) {
    if (english) {
      if (config.learning && !Object.hasOwn(Object.prototype, w.toLowerCase()))
        void writeUsage(w.toLowerCase())
          .then(readUsage)
          .then(setUsage)
          .catch(() => {});
      return;
    }
    if (config.learning && w.length <= 200 && /^[\u0900-\u097f ]+$/u.test(w))
      void writeUsage(w)
        .then(readUsage)
        .then(setUsage)
        .catch(() => message('Could not save learning'));
  }
  const restoreCaret = useRef<number | null>(null);
  useLayoutEffect(() => {
    const pos = restoreCaret.current;
    if (pos === null) return;
    restoreCaret.current = null;
    ref.current?.focus();
    ref.current?.setSelectionRange(pos, pos);
  });
  function insert(text: string, a: number, b: number, chosenWord = false) {
    const pos = a + text.length;
    const next = value.slice(0, a) + text + value.slice(b);
    markAccepted(chosenWord && !/\s$/.test(text) ? { value: next, pos } : null);
    restoreCaret.current = pos;
    change(next);
    setCursor(pos);
    select(0);
    pause(!chosenWord && !/\s$/.test(text));
  }
  function accept(w: string, space = false) {
    const source = base.find((c) => c.text === w)?.source;
    if (space && spellMode === 'automatic' && source === 'phonetic')
      w = autoCorrect(w, spelling).text;
    if (source !== 'literal') learn(w);
    if (
      comp &&
      (!space || selected > 0) &&
      config.learning &&
      source &&
      source !== 'literal' &&
      raw.length <= 100
    ) {
      try {
        repository.save({ ...personal, [raw.toLowerCase()]: w });
      } catch {
        message('Could not save mapping');
      }
    }
    if (comp && space && selected === 0 && !Object.hasOwn(personal, 'kala')) {
      const prev = value.slice(0, start),
        fixed = revise(prev, w);
      if (fixed !== prev) {
        insert(fixed + w + ' ', 0, end, true);
        return;
      }
    }
    insert(
      (afterChoice ? ' ' : '') +
        encode(w) +
        (space || (!raw && !right) ? ' ' : ''),
      start,
      end,
      true,
    );
  }
  function keydown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (ime || e.nativeEvent.isComposing) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) {
      if (!phon) directKey(e);
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      return;
    }
    const short = expansion(left);
    if (
      !english &&
      !blocked &&
      !legacy &&
      short &&
      [' ', 'Tab'].includes(e.key)
    ) {
      e.preventDefault();
      insert(short.text + ' ', cursor - short.key.length, cursor);
      return;
    }
    if (chosen && e.key === 'Escape') {
      if (comp) reject(raw, chosen);
      e.preventDefault();
      e.stopPropagation();
      pause(true);
      return;
    }
    if (chosen && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      select(
        (selected + (e.key === 'ArrowDown' ? 1 : -1) + options.length) %
          options.length,
      );
      return;
    }
    if (
      chosen &&
      ((config.tab && e.key === 'Tab') ||
        (comp && ['Enter', ' '].includes(e.key)))
    ) {
      e.preventDefault();
      accept(chosen, e.key === ' ');
      return;
    }
    if (!phon) {
      if (!blocked && [' ', 'Enter'].includes(e.key) && prefix) learn(prefix);
      directKey(e);
    }
  }
  const ghost =
    chosen && config.ghost && !right && end === cursor
      ? encode(chosen).startsWith(raw)
        ? (afterChoice ? ' ' : '') + encode(chosen).slice(raw.length)
        : ' → ' + encode(chosen)
      : '';
  function update(next: string[]) {
    try {
      savePhrases(next);
      setCustom(customPhrases());
      setDraft('');
      setEditing(-1);
      message('Saved');
    } catch (e) {
      message(String(e));
    }
  }
  return (
    <div style={{ minWidth: 0 }}>
      <Coach refresh={() => bump((v) => v + 1)} />
      {phon && (
        <button
          aria-pressed={english}
          onClick={() => {
            toggle(!english);
            markAccepted(null);
            select(0);
            pause(false);
          }}
        >
          {english ? 'English suggestions' : 'Hindi phonetic'} · toggle
        </button>
      )}
      {phon && !english && !ime && !right && (
        <PhraseHint
          left={left}
          prefs={personal}
          apply={(source, text) => {
            if (
              ref.current?.selectionStart === cursor &&
              ref.current.selectionEnd === cursor
            )
              insert(text, cursor - source.length, cursor, true);
          }}
        />
      )}
      {options.length > 0 && (
        <div
          role="listbox"
          aria-live="polite"
          aria-label={english ? 'English candidates' : 'Hindi candidates'}
          className="choices"
        >
          <strong>
            {prefix
              ? 'Complete'
              : english
                ? 'Next word'
                : 'Next word · अगला शब्द'}
          </strong>
          {options.map((w) => (
            <button
              type="button"
              role="option"
              aria-selected={chosen === w}
              style={
                chosen === w ? { background: '#245b52', color: 'white' } : {}
              }
              key={w}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => accept(w)}
            >
              {w}
            </button>
          ))}
        </div>
      )}
      <HighlightedEditor
        ghost={ghost}
        editorRef={ref}
        mode={legacy ? 'disabled' : spellMode}
        aria-label="Source text"
        aria-autocomplete="both"
        spellCheck={false}
        style={{ fontSize: size }}
        value={value}
        onCompositionStart={() => setIme(true)}
        onCompositionEnd={() => setIme(false)}
        onSelect={(e) => {
          const t = e.currentTarget;
          setCursor(t.selectionStart);
          select(0);
          if (t.selectionStart !== t.selectionEnd) pause(true);
          else if (cursor !== t.selectionStart) pause(false);
        }}
        onChange={(e) => {
          markAccepted(null);
          change(e.target.value);
          setCursor(e.target.selectionStart);
          pause(false);
          select(0);
        }}
        onPaste={(e) => {
          if (!phon || english) return;
          e.preventDefault();
          insert(
            transliterate(e.clipboardData.getData('text'), personal),
            e.currentTarget.selectionStart,
            e.currentTarget.selectionEnd,
          );
        }}
        onKeyDown={keydown}
      />
      <small>
        {english
          ? 'Space keeps your spelling · '
          : phon
            ? 'Space commits · Enter selects · '
            : ''}
        ↑ ↓ choose · Tab accepts · Esc dismisses
      </small>
      {failed && <p>Language files unavailable. Using built-in suggestions.</p>}
      <details>
        <summary>Intelligent typing settings</summary>
        {(
          [
            'autocomplete',
            'prediction',
            'phrases',
            'ghost',
            'learning',
            'tab',
          ] as const
        ).map((k) => (
          <label key={k} style={{ display: 'block' }}>
            <input
              type="checkbox"
              checked={config[k]}
              onChange={() => {
                const next = { ...config, [k]: !config[k] };
                setConfig(next);
                try {
                  saveSettings(next);
                } catch {
                  message('Settings could not be saved');
                }
              }}
            />
            {k}
          </label>
        ))}
        <h4>Custom phrases</h4>
        <input
          aria-label="Hindi phrase"
          placeholder="सादर धन्यवाद"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button
          onClick={() => {
            const next = [...custom];
            next[editing < 0 ? next.length : editing] = draft
              .trim()
              .replace(/\s+/g, ' ');
            update(next);
          }}
        >
          {editing < 0 ? 'Add phrase' : 'Save phrase'}
        </button>
        {custom.map((p, i) => (
          <div key={p}>
            {p}{' '}
            <button
              onClick={() => {
                setDraft(p);
                setEditing(i);
              }}
            >
              Edit
            </button>
            <button onClick={() => update(custom.filter((x) => x !== p))}>
              Delete
            </button>
          </div>
        ))}
        <button
          onClick={() =>
            void writeUsage()
              .then(() => setUsage({}))
              .catch((e) => message(String(e)))
          }
        >
          Reset learned usage
        </button>
        <button
          onClick={() =>
            void profile()
              .then((p) =>
                download(
                  new Blob([JSON.stringify(p)], { type: 'application/json' }),
                  'typing-profile.json',
                ),
              )
              .catch((e) => message(String(e)))
          }
        >
          Export preferences
        </button>
        <label>
          Import and replace preferences{' '}
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                if (file.size > 20000000) throw Error('File too large');
                const p = await restore(JSON.parse(await file.text()));
                setConfig(p.config);
                setUsage(p.usage);
                setCustom(p.custom);
                setEditing(-1);
                setDraft('');
                message('Preferences restored');
              } catch (err) {
                message(String(err));
              }
            }}
          />
        </label>
        <p role="status">{status}</p>
      </details>
    </div>
  );
}
