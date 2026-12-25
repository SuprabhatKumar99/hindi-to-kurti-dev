import { unicodeFont } from '../../lib/kruti';
import { useKruti } from '../../components/KrutiFonts';
import { restore, validateProfile } from '../intelligent-typing/preferences';
import { savePersonal, validatePersonal } from '../spellcheck/personal';
import { Review } from '../spellcheck/Review';
import type { Mode as SpellMode } from '../spellcheck/engine';
import { useEffect, useState, useRef, useCallback } from 'react';
import {
  createDoc,
  templates,
  validateDoc,
  type Doc,
  type Format,
} from './model';
import { backup, maxBytes, maxCount } from './backup';
import { list, save, importCopies } from './storage';
import { download, word } from './export';
import { unicodeToKrutiDev, krutiDevToUnicode } from '../converter/engine';
import { repository, validate } from '../transliteration/dictionary/repository';
const recovery = 'hinditype-recovery-v1';
export function Documents() {
  const [spellMode, setSpellMode] = useState<SpellMode>('suggestions');
  const [docs, setDocs] = useState<Doc[]>([]);
  const [draft, setDraft] = useState<Doc | null>(null);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState('Loading');
  const [query, setQuery] = useState('');
  const [trash, setTrash] = useState(false);
  const [sort, setSort] = useState('updatedAt');
  const [auto, setAuto] = useState(() => {
    try {
      return localStorage.getItem('hinditype-autosave') !== 'off';
    } catch {
      return false;
    }
  });
  const [encoding, setEncoding] = useState('unicode');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const refresh = useCallback(async () => setDocs(await list()), []);
  useEffect(() => {
    void list()
      .then((items) => {
        setDocs(items);
        const raw = localStorage.getItem(recovery);
        if (raw) {
          setDraft(validateDoc(JSON.parse(raw)));
          setDirty(true);
          setStatus('Recovered unsaved draft');
        } else {
          setDraft(
            items.find(
              (d) =>
                d.id === localStorage.getItem('hinditype-last') && !d.deleted,
            ) ?? null,
          );
          setStatus('Ready');
        }
      })
      .catch((e) => setStatus(String(e)));
  }, []);
  function change(d: Doc) {
    if (draft?.rich && d.id === draft.id && d.text !== draft.text) return;
    setDraft(d);
    setDirty(true);
    setStatus('Unsaved changes');
    try {
      localStorage.setItem(recovery, JSON.stringify(d));
    } catch {
      setStatus('Recovery storage unavailable; export a backup');
    }
  }
  const persist = useCallback(
    async (d: Doc) => {
      if (lock.current) return;
      lock.current = true;
      setBusy(true);
      try {
        const next = await save(d);
        setDraft(next);
        setDirty(false);
        localStorage.removeItem(recovery);
        localStorage.setItem('hinditype-last', next.id);
        setStatus('Saved locally');
        await refresh();
      } catch (e) {
        setStatus(String(e));
        setAuto(false);
      } finally {
        lock.current = false;
        setBusy(false);
      }
    },
    [refresh],
  );
  useEffect(() => {
    if (!auto || !dirty || !draft || busy) return;
    const timer = setTimeout(() => void persist(draft), 700);
    return () => clearTimeout(timer);
  }, [auto, dirty, draft, busy, persist]);
  const { font: legacyFont, picker } = useKruti();
  function open(d: Doc) {
    if (dirty && !confirm('Discard unsaved changes?')) return;
    localStorage.removeItem(recovery);
    setDraft(d);
    setDirty(false);
    localStorage.setItem('hinditype-last', d.id);
    setStatus('Opened');
  }
  const format = (f: Partial<Format>) =>
    draft && change({ ...draft, format: { ...draft.format, ...f } });
  async function exportFile(kind: string) {
    if (!draft) return;
    try {
      const name = draft.title.replace(/[^\p{L}\p{N} _-]/gu, '_') || 'document';
      if (kind === 'word' && draft.rich) {
        const { exportWord } = await import('../studio/export');
        await exportWord(
          draft.rich,
          name,
          unicodeFont(draft.format.font),
          draft.format.size,
          draft.format.line,
          draft.format.margin,
        );
        return;
      }
      if (kind === 'word' || kind === 'legacyWord')
        download(
          await word(draft, kind === 'legacyWord', false, legacyFont),
          name + '.docx',
        );
      else if (kind === 'json')
        download(
          new Blob(
            [JSON.stringify({ version: 1, documents: [draft] }, null, 2)],
            { type: 'application/json' },
          ),
          name + '.json',
        );
      else
        download(
          new Blob(
            [
              kind === 'legacy'
                ? unicodeToKrutiDev(draft.text).text
                : draft.text,
            ],
            { type: 'text/plain;charset=utf-8' },
          ),
          name + (kind === 'legacy' ? '.kruti.txt' : '.txt'),
        );
    } catch (e) {
      setStatus(String(e));
    }
  }
  async function importFile(file: File) {
    try {
      if (file.size > maxBytes) throw Error('File too large');
      const text = await file.text();
      if (file.name.endsWith('.json')) {
        const data = JSON.parse(text);
        if (data.version !== 1 || !Array.isArray(data.documents))
          throw Error('Unsupported backup');
        if (
          !Array.isArray(data.drafts ?? []) ||
          data.documents.length + (data.drafts?.length ?? 0) > maxCount
        )
          throw Error('Too many documents');
        const incoming = [...data.documents, ...(data.drafts ?? [])].map(
          validateDoc,
        ) as Doc[];
        const dictionary =
          data.dictionary === undefined ? null : validate(data.dictionary);
        const spelling =
          data.spelling === undefined ? null : validatePersonal(data.spelling);
        const typing =
          data.typing === undefined ? null : validateProfile(data.typing);
        await importCopies(incoming, data.versions);
        if (typing) await restore(typing);
        else {
          if (dictionary) repository.save(dictionary);
          if (spelling) savePersonal(spelling);
        }
        await refresh();
        window.dispatchEvent(new Event('ht-profile-refresh'));
        setStatus('Imported as copies');
      } else {
        const d = createDoc(
          file.name,
          encoding === 'kruti' ? krutiDevToUnicode(text).text : text,
        );
        if (encoding === 'kruti') {
          d.legacy = text;
          d.mode = 'kruti';
        }
        change(d);
      }
    } catch (e) {
      setStatus(String(e));
    }
  }
  return (
    <section className="workspace">
      <h1>My documents</h1>
      <p>
        Stored on this device. Browser data can be cleared; export backups
        regularly.
      </p>
      <div className="toolbar">
        <button disabled={busy} onClick={() => open(createDoc())}>
          New document
        </button>
        <select
          aria-label="Template"
          value=""
          onChange={(e) => {
            if (e.target.value)
              open(createDoc(e.target.value, templates[e.target.value]));
          }}
        >
          <option value="">Choose template</option>
          {Object.keys(templates).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <input
          aria-label="Search documents"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Sort"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="updatedAt">Recently edited</option>
          <option value="createdAt">Created</option>
          <option value="title">Name</option>
        </select>
        <label>
          <input
            type="checkbox"
            checked={trash}
            onChange={(e) => setTrash(e.target.checked)}
          />{' '}
          Trash
        </label>
      </div>
      <div className="toolbar">
        <select
          aria-label="Import encoding"
          value={encoding}
          onChange={(e) => setEncoding(e.target.value)}
        >
          <option value="unicode">Unicode TXT</option>
          <option value="kruti">Kruti Dev TXT</option>
        </select>
        <input
          aria-label="Import file"
          type="file"
          accept=".txt,.json"
          disabled={busy || dirty}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importFile(f);
            e.target.value = '';
          }}
        />
        <button
          onClick={() =>
            void backup()
              .then(() =>
                setStatus('Backup downloaded including active drafts'),
              )
              .catch((e) => setStatus(String(e)))
          }
        >
          Backup all saved documents
        </button>
      </div>
      <div className="toolbar">
        {docs
          .filter(
            (d) =>
              d.deleted === trash &&
              (d.title + ' ' + d.text)
                .toLowerCase()
                .includes(query.toLowerCase()),
          )
          .sort((a, b) =>
            sort === 'title'
              ? a.title.localeCompare(b.title)
              : sort === 'createdAt'
                ? b.createdAt.localeCompare(a.createdAt)
                : b.updatedAt.localeCompare(a.updatedAt),
          )
          .map((d) => (
            <button disabled={busy} key={d.id} onClick={() => open(d)}>
              {d.favorite ? '★ ' : ''}
              {d.title}
            </button>
          ))}
      </div>
      <p role="status">{status}</p>
      {draft?.rich && !draft.deleted && (
        <button
          className="tool"
          disabled={dirty || busy}
          onClick={() => {
            sessionStorage.setItem('ht-open', draft.id);
            location.hash = '/studio';
          }}
        >
          Edit formatted document in Writer
        </button>
      )}
      {draft && (
        <fieldset disabled={busy}>
          <div className="toolbar">
            <input
              aria-label="Saved document title"
              value={draft.title}
              onChange={(e) => change({ ...draft, title: e.target.value })}
            />
            <button onClick={() => void persist(draft)}>Save</button>
            <button
              onClick={() => change({ ...draft, favorite: !draft.favorite })}
            >
              {draft.favorite ? 'Unfavourite' : 'Favourite'}
            </button>
            <button
              onClick={() =>
                change({
                  ...draft,
                  id: crypto.randomUUID(),
                  revision: 0,
                  title: draft.title + ' copy',
                })
              }
            >
              Duplicate
            </button>
            <button
              onClick={() => {
                if (draft.deleted || confirm('Move to trash?'))
                  change({ ...draft, deleted: !draft.deleted });
              }}
            >
              {draft.deleted ? 'Restore' : 'Delete'}
            </button>
            <label>
              <input
                type="checkbox"
                checked={auto}
                onChange={(e) => {
                  setAuto(e.target.checked);
                  localStorage.setItem(
                    'hinditype-autosave',
                    e.target.checked ? 'on' : 'off',
                  );
                }}
              />{' '}
              Autosave
            </label>
          </div>
          <div className="toolbar">
            <label>
              Font{' '}
              <input
                value={draft.format.font}
                onChange={(e) => format({ font: e.target.value })}
              />
            </label>
            <label>
              Size{' '}
              <input
                type="number"
                min="8"
                max="96"
                value={draft.format.size}
                onChange={(e) => format({ size: +e.target.value })}
              />
            </label>
            {(['bold', 'italic', 'underline'] as const).map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={draft.format[k]}
                  onChange={(e) => format({ [k]: e.target.checked })}
                />
                {k}
              </label>
            ))}
            <select
              aria-label="Alignment"
              value={draft.format.align}
              onChange={(e) =>
                format({ align: e.target.value as Format['align'] })
              }
            >
              {['left', 'center', 'right', 'justify'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <select
              aria-label="Page size"
              value={draft.format.page}
              onChange={(e) =>
                format({ page: e.target.value as Format['page'] })
              }
            >
              <option>A4</option>
              <option>Letter</option>
            </select>
            {(['line', 'spacing', 'margin'] as const).map((k) => (
              <label key={k}>
                {k}
                <input
                  type="number"
                  step="0.25"
                  value={draft.format[k]}
                  onChange={(e) => format({ [k]: +e.target.value })}
                />
              </label>
            ))}
          </div>
          <Review
            text={draft.text}
            replace={(text) => change({ ...draft, text, legacy: undefined })}
            mode={spellMode}
            setMode={setSpellMode}
            editable={!draft.rich}
          />
          <textarea
            readOnly={!!draft.rich}
            aria-label="Canonical document text"
            rows={15}
            style={{
              width: '100%',
              fontFamily: unicodeFont(draft.format.font),
              fontSize: draft.format.size + 'pt',
              fontWeight: draft.format.bold ? 'bold' : 'normal',
              fontStyle: draft.format.italic ? 'italic' : 'normal',
              textDecoration: draft.format.underline ? 'underline' : 'none',
              textAlign: draft.format.align,
              lineHeight: draft.format.line,
            }}
            value={draft.text}
            onChange={(e) =>
              change({ ...draft, text: e.target.value, legacy: undefined })
            }
          />
          <div className="toolbar">
            {[
              ['word', 'Unicode DOCX'],
              ['legacyWord', 'Kruti Dev DOCX'],
              ['unicode', 'Unicode TXT'],
              ['legacy', 'Legacy encoded TXT'],
              ['json', 'JSON backup'],
            ].map(([k, label]) => (
              <button key={k} onClick={() => void exportFile(k)}>
                {label}
              </button>
            ))}
          </div>
          {picker}
          <p>
            Kruti Dev DOCX requires {legacyFont} on the recipient’s device.
            Legacy TXT loses font boundaries. Review conversion before use.
          </p>
        </fieldset>
      )}
    </section>
  );
}
