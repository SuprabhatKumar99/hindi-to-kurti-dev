import { isKruti } from '../../lib/kruti';
import { KrutiOptions } from '../../components/KrutiFonts';
import { PhraseHint } from '../intelligent-typing/PhraseHint';
import { reject } from '../intelligent-typing/feedback';
import './office.css';
import { ProofPages } from './ProofPages';
import { OfficePanel } from './OfficePanel';
import { blank, type Office } from './office';
import { Coach } from '../intelligent-typing/Coach';
import { writingMode } from '../intelligent-typing/domains';
import { KrutiPreview } from './KrutiPreview';
import { Ghost, hintKey } from './Ghost';
import { Layout, Size } from './Layout';
import Table from '@tiptap/extension-table';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TableRow from '@tiptap/extension-table-row';
import ImageNode from '@tiptap/extension-image';
import { historyFor } from '../documents/storage';
import type { Doc } from '../documents/model';
import { romanAt, optionsFor, commit, remember } from './phonetic';
import { pasteHindi } from './phonetic';
import { Languages, SlidersHorizontal, PanelRight, Save } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, type JSONContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextStyle from '@tiptap/extension-text-style';
import FontFamily from '@tiptap/extension-font-family';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import {
  Bold,
  Italic,
  Underline as U,
  Strikethrough,
  Highlighter,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Undo2,
  Redo2,
  Printer,
  FileDown,
} from 'lucide-react';
import { Ocr } from './Ocr';
import {
  amount,
  hindi,
  latin,
  letters,
  template,
  shortcuts,
  expansion,
} from './tools';
import { exportWord } from './export';
import { checkSpelling, safePairs } from '../spellcheck/engine';
import { loadPersonal } from '../spellcheck/personal';
import { createDoc } from '../documents/model';
import { list, save } from '../documents/storage';
import { rank } from '../intelligent-typing/rank';
import {
  settings,
  customPhrases,
  readUsage,
  writeUsage,
} from '../intelligent-typing/preferences';
import { repository } from '../transliteration/dictionary/repository';
const fonts = ['Mukta', 'Hind', 'Khand'];
const key = 'hinditype-writer-v1';
function initial() {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
export default function Studio() {
  const hi = localStorage.getItem('ht-ui') === 'hi';
  const [init] = useState(initial);
  const [identity, link] = useState<{ id: string; revision: number } | null>(
    init?.identity ?? null,
  );
  const [versions, historyList] = useState<Doc[]>([]);
  const [margin, setMargin] = useState<number>(init?.margin ?? 1);
  const [office, setOffice] = useState<Office>(init?.office ?? blank);
  const [focusMode, focus] = useState(false);
  const [floating, float] = useState(false);
  const [ruler, rulers] = useState(false);
  const [preview, previewing] = useState(false);
  const [savedDoc, rememberSaved] = useState<{
    doc: unknown;
    format: string;
  } | null>(null);
  const [saving, busy] = useState(false);
  const savingRef = useRef(false),
    unsafe = useRef(false);
  const openRef = useRef<HTMLSelectElement>(null);
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  const [panel] = useState(() =>
    new URLSearchParams(location.hash.split('?')[1]).get('panel'),
  );
  useEffect(() => {
    if (identity)
      void historyFor(identity.id)
        .then(historyList)
        .catch(() => historyList([]));
    else historyList([]);
  }, [identity]);
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => keys.current(e);
    const leave = (e: BeforeUnloadEvent) => {
      if (unsafe.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener('keydown', keydown);
    window.addEventListener('beforeunload', leave);
    return () => {
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('beforeunload', leave);
    };
  }, []);

  const [phonetic, setPhonetic] = useState(init?.phonetic !== false),
    [formatting, showFormatting] = useState(() => window.innerWidth > 700),
    [tools, showTools] = useState(() => !!panel || window.innerWidth > 1050);
  const mode = useRef(phonetic),
    skip = useRef<number | null>(null),
    active = useRef(0);
  const [index, highlight] = useState(0);
  function choose(i: number) {
    active.current = i;
    highlight(i);
  }

  const [dismissed, dismiss] = useState<number | null>(null);
  const [incoming, clearIncoming] = useState(() => {
    try {
      return sessionStorage.getItem('writer-incoming');
    } catch {
      return null;
    }
  });
  const [title, name] = useState<string>(init?.title ?? 'Untitled letter'),
    [font, face] = useState<string>(init?.font ?? fonts[0]),
    [size, scale] = useState<number>(init?.size ?? 21),
    [line, space] = useState<number>(init?.line ?? 1.7);
  const [msg, tell] = useState('Local draft'),
    [auto, automatic] = useState(false),
    [num, number] = useState('1250'),
    [money, currency] = useState(true),
    [find, search] = useState(''),
    [replace, withText] = useState('');
  const [answer, setAnswer] = useState<{ id: string; items: string[] }>({
    id: '',
    items: [],
  });
  const [issues, review] = useState<
    { from: number; to: number; word: string; fix: string; label: string }[]
  >([]);
  const [docs, load] = useState<Awaited<ReturnType<typeof list>>>([]);
  const worker = useRef<Worker | null>(null),
    selection = useRef<string[]>([]),
    autoref = useRef(false);
  const pasting = useRef(false);
  const pending = useRef<{ pos: number; word: string } | null>(null);
  const editor = useEditor({
    onUpdate({ editor: current, transaction }) {
      if (!transaction.docChanged) return;
      const { selection } = current.state;
      const word = mode.current && selection.empty && romanAt(selection.$from);
      pending.current = word ? { pos: selection.from, word } : null;
    },
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2] } }),
      Ghost,
      Table,
      TableCell,
      TableHeader,
      TableRow,
      Size,
      ImageNode.extend({
        parseHTML() {
          return [{ tag: 'img[src^="data:image/jpeg;base64,"]' }];
        },
      }).configure({ allowBase64: true }),
      Underline,
      TextStyle,
      FontFamily,
      Color,
      Highlight,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
    ],
    content: init?.content ?? '',
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-label': 'Hindi document',
        'aria-multiline': 'true',
        lang: 'hi',
        spellcheck: 'false',
        autocorrect: 'off',
        autocapitalize: 'off',
        autocomplete: 'off',
      },
      handleDOMEvents: {
        beforeinput(view, event) {
          if (
            event.inputType !== 'insertText' ||
            event.isComposing ||
            !mode.current ||
            view.composing ||
            !event.cancelable ||
            skip.current === view.state.selection.from ||
            !event.data ||
            !/^([ ,!?।])$/u.test(event.data)
          )
            return false;
          if (commit(view, event.data)) {
            event.preventDefault();
            return true;
          }
          return false;
        },
      },
      handleTextInput(view, from, to, text) {
        if (
          !mode.current ||
          from !== to ||
          view.composing ||
          skip.current === from ||
          from !== view.state.selection.from
        )
          return false;
        if (/^[ ,!?।]$/u.test(text)) return commit(view, text);
        return false;
      },
      handlePaste(view, event) {
        if (pasting.current) return false;
        const text = event.clipboardData?.getData('text/plain');
        if (
          !mode.current ||
          !text ||
          !/[a-z]/i.test(text) ||
          event.clipboardData?.getData('text/html').includes('data-pm-slice')
        )
          return false;
        const converted = pasteHindi(text);
        if (converted === text) return false;
        pasting.current = true;
        try {
          view.pasteText(converted);
        } finally {
          pasting.current = false;
        }
        return true;
      },
      handleKeyDown(view, e) {
        const point = view.state.selection.$from;
        const roman =
          mode.current &&
          view.state.selection.empty &&
          !e.isComposing &&
          !view.composing &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          skip.current !== point.pos &&
          romanAt(point);
        if (roman) {
          if (e.key === 'Escape') {
            reject(roman, selection.current[0]);
            pending.current = null;
            skip.current = point.pos;
            dismiss(point.pos);
            selection.current = [];
            return true;
          }
          if (
            ['ArrowUp', 'ArrowDown'].includes(e.key) &&
            selection.current.length
          ) {
            const n = selection.current.length;
            choose((active.current + (e.key === 'ArrowUp' ? n - 1 : 1)) % n);
            return true;
          }
          if (
            (!e.shiftKey && [' ', 'Enter', 'Tab'].includes(e.key)) ||
            /^[,!?।]$/u.test(e.key)
          ) {
            if (e.key === 'Tab' && !settings().tab) return false;
            const selected = active.current
              ? selection.current[active.current]
              : undefined;
            const done = commit(
              view,
              ['Tab', 'Enter'].includes(e.key) ? '' : e.key,
              selected,
              !!selected,
            );
            choose(0);
            return done;
          }
        }
        if (
          e.isComposing ||
          view.composing ||
          e.ctrlKey ||
          e.altKey ||
          e.shiftKey ||
          e.metaKey
        )
          return false;
        const { state } = view,
          { $from, empty } = state.selection;
        if (e.key === 'Escape' && selection.current.length) {
          dismiss($from.pos);
          selection.current = [];
          return true;
        }
        if (!mode.current) {
          if (
            e.key !== 'Tab' ||
            !settings().tab ||
            !empty ||
            !selection.current.length
          )
            return false;
          const word =
            $from.parent
              .textBetween(0, $from.parentOffset)
              .match(/[a-z]+$/i)?.[0] ?? '';
          const choice = selection.current[0];
          view.dispatch(
            state.tr.insertText(
              choice + ' ',
              $from.pos - word.length,
              $from.pos,
            ),
          );
          if (
            settings().learning &&
            !Object.hasOwn(Object.prototype, choice.toLowerCase())
          )
            void writeUsage(choice.toLowerCase()).catch(() => {});
          return true;
        }
        if (e.key === 'Tab' && !settings().tab) return false;
        if (!empty || ![' ', 'Tab'].includes(e.key)) return false;
        const left = $from.parent.textBetween(0, $from.parentOffset),
          short = expansion(left),
          word = left.match(/[ऀ-ॣ]+$/u)?.[0] ?? '';
        const fix =
          autoref.current &&
          Object.hasOwn(safePairs, word) &&
          !loadPersonal().includes(word)
            ? safePairs[word]
            : null;
        const choice =
          short?.text ?? (e.key === 'Tab' ? selection.current[0] : fix);
        if (!choice) return false;
        view.dispatch(
          state.tr.insertText(
            choice + ' ',
            $from.pos - (short?.key.length ?? word.length),
            $from.pos,
          ),
        );
        if (e.key === 'Tab' && !short && settings().learning)
          void writeUsage(choice).catch(() => {});
        if (fix && choice === fix)
          tell('Corrected ' + word + ' → ' + choice + ' · Ctrl+Z to undo');
        return true;
      },
    },
  });
  const doc = editor?.state.doc;
  const [coach, bump] = useState(0);
  const opened = useRef(false),
    openCurrent = useRef<(d: Doc) => void>(() => {});
  useEffect(() => {
    if (!editor || opened.current) return;
    const id = sessionStorage.getItem('ht-open');
    if (!id) return;
    const item = docs.find((d) => d.id === id);
    if (!item) return;
    opened.current = true;
    sessionStorage.removeItem('ht-open');
    openCurrent.current(item);
  }, [editor, docs]);
  const pos = editor?.state.selection.$from;
  const left = pos?.parent.textBetween(0, pos.parentOffset) ?? '';
  const roman =
    phonetic && pos && editor?.state.selection.empty ? romanAt(pos) : null;
  const prefix = !phonetic
      ? (left.match(/(?:^|[\s(])([a-z]+)$/i)?.[1] ?? '')
      : (roman ?? left.match(/[ऀ-ॣ]+$/u)?.[0] ?? ''),
    context =
      left
        .slice(0, left.length - prefix.length)
        .split(/[।!?]/)
        .at(-1) ?? '';
  const enabled =
    editor?.state.selection.empty &&
    !!pos &&
    (roman || !pos.nodeAfter?.isText || /^\s/.test(pos.nodeAfter.text ?? '')) &&
    (!!prefix || (/\s$/.test(left) && !!context.trim()));
  const id = JSON.stringify([prefix, context, enabled, roman, phonetic, coach]);
  useEffect(() => {
    choose(0);
    skip.current = null;
  }, [id, pos?.pos]);

  useEffect(() => {
    if (pos?.pos !== dismissed) dismiss(null);
  }, [pos?.pos, dismissed]);
  const exact = roman ? optionsFor(roman, left) : [];
  const items =
    enabled && dismissed !== pos?.pos
      ? answer.id === id
        ? roman
          ? [
              ...new Set([
                ...exact.filter((w) => w !== roman).slice(0, 3),
                ...answer.items.filter((w) => w !== roman),
                roman,
              ]),
            ].slice(0, settings().limit)
          : answer.items
        : exact
      : [];
  selection.current = items;
  const suggestion = items[index] ?? items[0];
  const hint =
    suggestion && settings().ghost && !preview
      ? suggestion.startsWith(prefix)
        ? suggestion.slice(prefix.length)
        : ' → ' + suggestion
      : '';
  useEffect(() => {
    if (!editor || editor.isDestroyed || editor.view.composing) return;
    if (hintKey.getState(editor.state) !== hint)
      editor.view.dispatch(
        editor.state.tr.setMeta(hintKey, hint).setMeta('addToHistory', false),
      );
  }, [editor, hint, doc, pos?.pos]);
  useEffect(() => {
    void list()
      .then(load)
      .catch(() => tell('Document storage unavailable'));
    try {
      const w = new Worker(
        new URL('../intelligent-typing/language.worker.ts', import.meta.url),
        { type: 'module' },
      );
      worker.current = w;
      w.postMessage({ base: new URL('./', document.baseURI).href });
      return () => w.terminate();
    } catch {
      tell('Using basic suggestions');
    }
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const q = {
      domain: writingMode(),
      english: !phonetic,
      prefix,
      context,
      usage: {},
      personal: repository.load(),
      custom: customPhrases(),
      config: settings(),
      spelling: loadPersonal(),
      exact: roman ? optionsFor(roman, left) : [],
    };
    if (!prefix) setAnswer({ id, items: rank([], {}, q) });
    const w = worker.current;
    if (w) {
      w.onmessage = (e) => {
        if (active && e.data.id === id) setAnswer({ id, items: e.data.list });
      };
      void readUsage()
        .catch(() => ({}))
        .then((usage) => {
          if (active) w.postMessage({ id, q: { ...q, usage } });
        });
    } else setAnswer({ id, items: rank([], {}, q) });
    return () => {
      active = false;
    };
  }, [prefix, context, id, enabled, roman, left, phonetic]);
  useEffect(() => {
    if (!doc) return;
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          content: doc.toJSON(),
          text: doc.textBetween(0, doc.content.size, '\n'),
          title,
          font,
          size,
          line,
          margin,
          identity,
          office,
          phonetic,
        }),
      );
      unsafe.current = false;
    } catch {
      unsafe.current = true;
      tell('Draft storage full · export a copy');
    }
    review([]);
    const timer = setTimeout(() => {
      const found: typeof issues = [];
      const personal = loadPersonal();
      doc.descendants((node, p) => {
        if (node.isTextblock) {
          const t = node.textBetween(0, node.content.size, '', ' ');
          for (const issue of checkSpelling(t, personal).issues)
            found.push({
              from: p + 1 + issue.start,
              to: p + 1 + issue.end,
              word: issue.word,
              fix: issue.candidates[0].word,
              label: issue.category === 'context' ? 'Grammar' : 'Spelling',
            });
          for (const m of t.matchAll(/([ऀ-ॣ]+)\s+\1(?=\s|$|।)/gu))
            found.push({
              from: p + 1 + m.index!,
              to: p + 1 + m.index! + m[0].length,
              word: m[0],
              fix: m[1],
              label: 'Repeated word',
            });
          return false;
        }
      });
      review(found.slice(0, 30));
    }, 300);
    return () => clearTimeout(timer);
  }, [doc, title, font, size, line, margin, identity, phonetic, office]);
  if (!editor) return null;
  const ed = editor,
    text = ed.getText(),
    out = amount(num, money);
  function finish() {
    const last = pending.current;
    if (
      !mode.current ||
      !last ||
      ed.view.composing ||
      last.pos > ed.state.doc.content.size
    )
      return;
    const point = ed.state.doc.resolve(last.pos);
    if (romanAt(point) !== last.word) return;
    if (ed.state.selection.empty && last.pos === ed.state.selection.from)
      commit(ed.view, '');
    else {
      const chosen = optionsFor(
        last.word,
        point.parent.textBetween(0, point.parentOffset, '', '\n'),
      )[0];
      ed.view.dispatch(
        ed.state.tr.insertText(chosen, last.pos - last.word.length, last.pos),
      );
    }
    pending.current = null;
  }
  function openDoc(d: Doc) {
    if (!setDocument(d.text, d.title, d.rich)) return;
    link({ id: d.id, revision: d.revision });
    setOffice(d.office ?? blank);
    face(d.format.font);
    scale(d.format.size);
    space(d.format.line);
    setMargin(d.format.margin);
  }
  openCurrent.current = openDoc;
  async function persist(copy = false, ask = false) {
    if (savingRef.current) return;
    finish();
    const target = ask ? prompt('Save as', title + ' copy') : title;
    if (target === null) return;
    const filename = target.trim() || 'Untitled letter';
    savingRef.current = true;
    busy(true);
    tell('Saving…');
    try {
      const current =
        identity && !copy ? docs.find((d) => d.id === identity.id) : null;
      if (!copy && identity && !current)
        throw Error('Document unavailable. Save a copy.');
      const base = current ?? createDoc(filename);
      const snapshot = ed.state.doc;
      const next = await save({
        ...base,
        revision: current ? identity!.revision : 0,
        title: filename,
        text: ed.getText(),
        mode: 'unicode',
        legacy: undefined,
        format: { ...base.format, font, size, line, margin },
        office,
        rich: ed.getJSON(),
      });
      rememberSaved({
        doc: snapshot,
        format: JSON.stringify([filename, font, size, line, margin, office]),
      });
      link({ id: next.id, revision: next.revision });
      name(filename);
      load(await list());
      tell(copy ? 'Copy saved in My Documents' : 'Saved in My Documents');
    } catch (e) {
      tell(String(e));
    } finally {
      savingRef.current = false;
      busy(false);
    }
  }
  keys.current = (e) => {
    if (e.key === 'Escape') {
      previewing(false);
      focus(false);
      return;
    }
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    if (!['s', 'n', 'o', 'p', '/'].includes(k)) return;
    e.preventDefault();
    if (k === 's') void persist(e.shiftKey, e.shiftKey);
    if (k === 'n') setDocument('', 'Untitled letter');
    if (k === 'o') {
      showTools(true);
      requestAnimationFrame(() => openRef.current?.focus());
    }
    if (k === 'p') {
      finish();
      window.print();
    }
    if (k === '/') {
      pending.current = null;
      mode.current = !mode.current;
      setPhonetic(mode.current);
      ed.view.focus();
    }
  };
  function insert(s: string) {
    ed.chain()
      .focus()
      .command(({ tr }) => {
        tr.insertText(s);
        return true;
      })
      .run();
  }
  function setDocument(s: string, t: string, content?: JSONContent) {
    if (savingRef.current) return false;
    if (
      !ed.isEmpty &&
      !confirm('Replace your local draft? Save a copy first if needed.')
    )
      return;
    ed.commands.setContent(
      content ?? {
        type: 'doc',
        content: s.split('\n').map((line) => ({
          type: 'paragraph',
          content: line ? [{ type: 'text', text: line }] : [],
        })),
      },
      true,
    );
    setOffice(blank);
    link(null);
    pending.current = null;
    name(t);
    tell('Draft opened');
    return true;
  }
  function all() {
    if (!find) return;
    const tr = ed.state.tr,
      locations: number[] = [];
    ed.state.doc.descendants((n, p) => {
      if (n.isText)
        for (
          let i = n.text!.indexOf(find);
          i !== -1;
          i = n.text!.indexOf(find, i + find.length)
        )
          locations.push(p + i);
    });
    for (const i of locations.reverse())
      tr.insertText(replace, i, i + find.length);
    ed.view.dispatch(tr);
    tell(locations.length + ' replacements');
  }
  function action(
    label: string,
    Icon: typeof Bold,
    fn: () => unknown,
    pressed?: boolean,
  ) {
    return (
      <button
        key={label}
        aria-label={label}
        title={label}
        aria-pressed={pressed}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => fn()}
      >
        <Icon size={17} />
      </button>
    );
  }
  return (
    <section
      className={
        'writer' +
        (preview ? ' previewing' : '') +
        (focusMode ? ' focused' : '') +
        (ruler ? ' ruled' : '')
      }
      style={
        {
          '--indent': office.indent + 'px',
          '--tabs': String(office.tab),
        } as React.CSSProperties
      }
    >
      {preview && (
        <ProofPages
          ed={ed}
          office={office}
          font={font}
          size={size}
          margin={margin}
          line={line}
          close={() => previewing(false)}
        />
      )}
      <style>
        {preview
          ? '@page {size:A4 ' +
            (office.landscape ? 'landscape' : 'portrait') +
            ';margin:0}'
          : '@page {size:A4;margin:' + margin + 'in}'}
      </style>
      <div className="writerHead">
        <div>
          <h1>{hi ? 'हिंदी लेखक' : 'Hindi Writer'}</h1>
        </div>
        <input
          value={title}
          maxLength={150}
          onChange={(e) => name(e.target.value)}
          aria-label="Writer title"
        />
        <button
          className="primary"
          disabled={saving}
          onClick={() => void persist()}
        >
          <Save size={16} /> {hi ? 'सहेजें' : 'Save'}
        </button>
        <button disabled={saving} onClick={() => void persist(true)}>
          {hi ? 'प्रतिलिपि' : 'Save copy'}
        </button>
        <button disabled={saving} onClick={() => void persist(true, true)}>
          {hi ? 'नए नाम से' : 'Save as'}
        </button>
        <button
          onClick={async () => {
            try {
              finish();
              await new Promise((r) => requestAnimationFrame(r));
              tell('Preparing PDF…');
              await (
                await import('./pdf')
              ).pdf(document.querySelector('.writer .paper')!, title, margin);
              tell('PDF downloaded');
            } catch (e) {
              tell(String(e));
            }
          }}
        >
          PDF
        </button>
        <button
          onClick={() => {
            finish();
            previewing(!preview);
          }}
        >
          {preview ? 'Close preview' : 'A4 preview'}
        </button>
        <button
          onClick={() =>
            void (finish(),
            exportWord(
              ed.getJSON(),
              title,
              font,
              size,
              line,
              margin,
              office,
            )).catch((e) => tell(String(e)))
          }
        >
          <FileDown size={16} />
          Word
        </button>
        <button
          className="primary"
          onClick={async () => {
            finish();
            await document.fonts.ready;
            window.print();
          }}
        >
          <Printer size={16} />
          {hi ? 'प्रिंट / PDF' : 'Print / PDF'}
        </button>
      </div>
      {incoming && (
        <div className="choices">
          Workspace text ready
          <button
            onClick={() => {
              insert(incoming);
              sessionStorage.removeItem('writer-incoming');
              clearIncoming(null);
            }}
          >
            Insert into draft
          </button>
          <button
            onClick={() => {
              sessionStorage.removeItem('writer-incoming');
              clearIncoming(null);
            }}
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="saveStatus">
        {msg} · {identity ? 'Revision ' + identity.revision : 'New draft'} ·{' '}
        {savedDoc?.doc === doc &&
        savedDoc?.format ===
          JSON.stringify([title, font, size, line, margin, office])
          ? 'Saved'
          : 'Local draft'}{' '}
        · Ctrl+S save · Ctrl+/ language
      </div>
      <OfficePanel
        ed={ed}
        options={office}
        set={setOffice}
        insert={insert}
        docs={docs.filter((d) => !d.deleted)}
        text={text}
        margin={margin}
        font={font}
        size={size}
        line={line}
        notify={tell}
        finish={finish}
      />
      <Coach refresh={() => bump((v) => v + 1)} />
      <Layout ed={ed} margin={margin} change={setMargin} error={tell} />
      <div className="writingControls">
        <div className="languageMode" role="group" aria-label="Typing language">
          <button
            aria-pressed={phonetic}
            onClick={() => {
              mode.current = true;
              setPhonetic(true);
              dismiss(null);
              skip.current = null;
              ed.view.focus();
            }}
          >
            <Languages size={17} /> Hindi <span>अ</span>
          </button>
          <button
            aria-pressed={!phonetic}
            onClick={() => {
              pending.current = null;
              mode.current = false;
              setPhonetic(false);
              ed.view.focus();
            }}
          >
            English
          </button>
        </div>
        <button onClick={() => focus(!focusMode)}>
          {focusMode ? 'Exit focus' : 'Focus'}
        </button>
        <button aria-pressed={ruler} onClick={() => rulers(!ruler)}>
          Rulers
        </button>
        <button aria-pressed={floating} onClick={() => float(!floating)}>
          At caret
        </button>
        <button
          aria-expanded={formatting}
          aria-controls="format-strip"
          onClick={() => showFormatting(!formatting)}
        >
          <SlidersHorizontal size={16} /> {hi ? 'स्वरूप' : 'Format'}
        </button>
        <button
          aria-expanded={tools}
          aria-controls="writer-tools"
          onClick={() => showTools(!tools)}
        >
          <PanelRight size={16} /> {hi ? 'उपकरण' : 'Tools'}
        </button>
      </div>
      <div
        id="format-strip"
        hidden={!formatting}
        className="ribbon"
        role="group"
        aria-label="Formatting"
      >
        {action('Undo', Undo2, () => ed.chain().focus().undo().run())}
        {action('Redo', Redo2, () => ed.chain().focus().redo().run())}
        <select
          aria-label="Paragraph style"
          value={
            ed.isActive('heading', { level: 1 })
              ? 1
              : ed.isActive('heading', { level: 2 })
                ? 2
                : 0
          }
          onChange={(e) => {
            const v = +e.target.value;
            const c = ed.chain().focus();
            if (v) c.setHeading({ level: v === 1 ? 1 : 2 }).run();
            else c.setParagraph().run();
          }}
        >
          <option value={0}>Paragraph</option>
          <option value={1}>Title</option>
          <option value={2}>Heading</option>
        </select>
        <select
          aria-label="Page font"
          value={font}
          onChange={(e) => face(e.target.value)}
        >
          <KrutiOptions value={font} />
          {fonts.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <select
          aria-label="Page font size"
          value={size}
          onChange={(e) => scale(+e.target.value)}
        >
          {[14, 16, 18, 21, 24, 28, 32, 36].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <select
          aria-label="Line spacing"
          value={line}
          onChange={(e) => space(+e.target.value)}
        >
          {[1.2, 1.5, 1.7, 2, 2.5].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        {action(
          'Bold',
          Bold,
          () => ed.chain().focus().toggleBold().run(),
          ed.isActive('bold'),
        )}
        {action(
          'Italic',
          Italic,
          () => ed.chain().focus().toggleItalic().run(),
          ed.isActive('italic'),
        )}
        {action(
          'Underline',
          U,
          () => ed.chain().focus().toggleUnderline().run(),
          ed.isActive('underline'),
        )}
        {action(
          'Strike',
          Strikethrough,
          () => ed.chain().focus().toggleStrike().run(),
          ed.isActive('strike'),
        )}
        {action(
          'Highlight',
          Highlighter,
          () => ed.chain().focus().toggleHighlight().run(),
          ed.isActive('highlight'),
        )}
        <input
          type="color"
          aria-label="Text colour"
          onChange={(e) => ed.chain().focus().setColor(e.target.value).run()}
        />
        {(['left', 'center', 'right', 'justify'] as const).map((a, i) =>
          action(
            a,
            [AlignLeft, AlignCenter, AlignRight, AlignJustify][i],
            () => ed.chain().focus().setTextAlign(a).run(),
            ed.isActive({ textAlign: a }),
          ),
        )}
        {action(
          'Bullets',
          List,
          () => ed.chain().focus().toggleBulletList().run(),
          ed.isActive('bulletList'),
        )}
        {action(
          'Numbering',
          ListOrdered,
          () => ed.chain().focus().toggleOrderedList().run(),
          ed.isActive('orderedList'),
        )}
      </div>
      {phonetic &&
        !preview &&
        pos &&
        !pos.nodeAfter &&
        ed.state.selection.empty &&
        !ed.view.composing && (
          <PhraseHint
            left={pos.parent.textBetween(0, pos.parentOffset, '', '\n')}
            prefs={repository.load()}
            apply={(source, text) => {
              const { empty, $from, from } = ed.state.selection;
              if (
                !empty ||
                $from.nodeAfter ||
                $from.parentOffset < source.length ||
                $from.parent.textBetween(
                  $from.parentOffset - source.length,
                  $from.parentOffset,
                  '',
                  '\n',
                ) !== source
              )
                return;
              ed.view.dispatch(
                ed.state.tr
                  .insertText(text, from - source.length, from)
                  .scrollIntoView(),
              );
              ed.view.focus();
            }}
          />
        )}
      <div
        className="choices writerHints"
        ref={(node) => {
          if (!node || !floating || !items.length || preview || !ed.isFocused)
            return;
          requestAnimationFrame(() => {
            if (node.isConnected && !ed.isDestroyed) {
              const r = ed.view.coordsAtPos(ed.state.selection.from);
              node.style.left =
                Math.max(
                  6,
                  Math.min(r.left, window.innerWidth - node.offsetWidth - 8),
                ) + 'px';
              node.style.top =
                Math.max(
                  8,
                  r.bottom + node.offsetHeight + 8 > innerHeight
                    ? r.top - node.offsetHeight - 6
                    : r.bottom + 6,
                ) + 'px';
            }
          });
        }}
        style={
          floating && items.length && !preview && ed.isFocused
            ? {
                position: 'fixed',
                top: 80,
                left: 12,
                maxWidth: 'min(630px,96vw)',
                zIndex: 50,
                boxShadow: '0 6px 28px #0002',
              }
            : {}
        }
        aria-live="polite"
      >
        <strong>
          {!phonetic
            ? 'English'
            : roman
              ? 'Hindi · ' + roman
              : prefix
                ? 'Complete'
                : 'Next word · अगला शब्द'}
        </strong>
        {items.length ? (
          items.map((w, i) => (
            <button
              key={w}
              aria-pressed={i === index}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                if (roman) remember(roman, w, true);
                const from = ed.state.selection.from;
                ed.chain()
                  .focus()
                  .command(({ tr }) => {
                    tr.insertText(w + ' ', from - prefix.length, from);
                    return true;
                  })
                  .run();
                if (
                  !roman &&
                  settings().learning &&
                  !Object.hasOwn(Object.prototype, w.toLowerCase())
                )
                  void writeUsage(w.toLowerCase()).catch(() => {});
              }}
            >
              {w}
            </button>
          ))
        ) : (
          <small>
            {phonetic
              ? 'Type namaste + Space → नमस्ते · Esc keeps English'
              : 'English · Tab accepts a suggestion, Space keeps your spelling.'}
          </small>
        )}
      </div>
      {isKruti(font) && (
        <KrutiPreview
          font={font}
          choose={face}
          text={
            roman &&
            suggestion &&
            ed.state.selection.from === ed.state.doc.content.size - 1 &&
            text.endsWith(roman)
              ? text.slice(0, -roman.length) + suggestion
              : text
          }
          size={size}
        />
      )}
      <div className={'writerGrid' + (tools ? '' : ' fullPage')}>
        <div>
          <div
            className="paper"
            onClick={() => ed.view.focus()}
            style={{
              fontFamily: isKruti(font) ? 'Mukta' : font,
              fontSize: size,
              lineHeight: line,
              ...(preview ? { padding: margin + 'in' } : {}),
            }}
          >
            <EditorContent editor={ed} />
          </div>
          <div className="footnote">
            {text.trim() ? text.trim().split(/\s+/).length : 0} words ·{' '}
            {Array.from(text).length} characters{' '}
            <span role="status">{msg}</span>
          </div>
        </div>
        <div className="desk" id="writer-tools" hidden={!tools}>
          <details open>
            <summary>
              {hi ? 'दस्तावेज़ और प्रारूप' : 'Documents & templates'}
            </summary>
            <button onClick={() => setDocument('', 'Untitled letter')}>
              {hi ? 'नया पृष्ठ' : 'New page'}
            </button>
            <select
              disabled={saving}
              ref={openRef}
              aria-label="Open saved document"
              value=""
              onChange={(e) => {
                const d = docs.find((v) => v.id === e.target.value);
                if (d) openDoc(d);
              }}
            >
              <option value="">
                {hi ? 'दस्तावेज़ खोलें' : 'Open saved copy'}
              </option>
              {docs
                .filter((d) => !d.deleted)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
            </select>
            {versions.length > 0 && (
              <select
                aria-label="Version history"
                value=""
                onChange={(e) => {
                  const d = versions[Number(e.target.value)];
                  if (d && identity)
                    openDoc({ ...d, revision: identity.revision });
                }}
              >
                <option value="">Restore earlier version</option>
                {versions.map((d, i) => (
                  <option key={i} value={i}>
                    v{d.revision} · {new Date(d.updatedAt).toLocaleString()}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label="Office template"
              value=""
              onChange={(e) => {
                const t = e.target.value;
                if (t) setDocument(template(t), t);
              }}
            >
              <option value="">
                {hi ? '१९ कार्यालय प्रारूप' : '19 office templates'}
              </option>
              {Object.keys(letters).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <small>Replace the bracketed fields before printing.</small>
          </details>
          <details open>
            <summary>Language review · {issues.length}</summary>
            <label>
              <input
                type="checkbox"
                checked={auto}
                onChange={(e) => {
                  automatic(e.target.checked);
                  autoref.current = e.target.checked;
                }}
              />{' '}
              Auto-correct on Space
            </label>
            {issues.map((i) => (
              <button
                key={i.from + i.label}
                onClick={() =>
                  ed
                    .chain()
                    .focus()
                    .command(({ tr }) => {
                      tr.insertText(i.fix, i.from, i.to);
                      return true;
                    })
                    .run()
                }
              >
                {i.label} · {i.word} → {i.fix}
              </button>
            ))}
          </details>
          <details open={panel === 'ocr'}>
            <summary>
              {hi
                ? 'पीडीएफ, वर्ड और चित्र से हिंदी · OCR'
                : 'PDF, Word & Image to Hindi · OCR'}
            </summary>
            <Ocr insert={insert} />
          </details>
          <details open={panel === 'tools'}>
            <summary>{hi ? 'अंकों को शब्दों में' : 'Number to words'}</summary>
            <input
              aria-label="Number"
              value={num}
              onChange={(e) => number(e.target.value)}
            />
            <label>
              <input
                type="checkbox"
                checked={money}
                onChange={(e) => currency(e.target.checked)}
              />{' '}
              Rupees
            </label>
            <p>{out || 'Enter up to 9 digits and 2 decimal places'}</p>
            <button disabled={!out} onClick={() => insert(out)}>
              Insert words
            </button>
            <button onClick={() => insert(hindi(num))}>१२३</button>
            <button onClick={() => insert(latin(num))}>123</button>
          </details>
          <details>
            <summary>{hi ? 'शॉर्टकट' : 'Shortcuts'}</summary>
            <small>Type a code then Space, or choose below.</small>
            {Object.entries(shortcuts).map(([k, v]) => (
              <button key={k} onClick={() => insert(expansion(k)!.text + ' ')}>
                {k} · {v}
              </button>
            ))}
          </details>
          <details>
            <summary>{hi ? 'फ़ॉन्ट की तुलना' : 'Compare fonts'}</summary>
            {fonts.map((f) => (
              <button key={f} onClick={() => face(f)}>
                <small>{f}</small>
                <span style={{ fontFamily: f, fontSize: 23 }}>
                  {text.trim().slice(0, 42) || 'हिंदी भाषा और साहित्य'}
                </span>
              </button>
            ))}
          </details>
          <details>
            <summary>{hi ? 'खोजें और बदलें' : 'Find and replace'}</summary>
            <input
              placeholder="Find"
              aria-label="Find"
              value={find}
              onChange={(e) => search(e.target.value)}
            />
            <input
              placeholder="Replace with"
              aria-label="Replace with"
              value={replace}
              onChange={(e) => withText(e.target.value)}
            />
            <button onClick={all}>Replace all</button>
          </details>
        </div>
      </div>
    </section>
  );
}
