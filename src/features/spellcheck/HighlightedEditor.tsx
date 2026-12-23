import {
  useEffect,
  useRef,
  useState,
  type TextareaHTMLAttributes,
  type RefObject,
} from 'react';
import { checkSpelling, type Mode } from './engine';
import { loadPersonal } from './personal';
export function HighlightedEditor({
  editorRef,
  mode,
  ghost = '',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  ghost?: string;
  editorRef: RefObject<HTMLTextAreaElement | null>;
  mode: Mode;
}) {
  const text = String(props.value ?? '');
  const [snapshot, setSnapshot] = useState<ReturnType<typeof checkSpelling>>({
    text: '',
    issues: [],
  });
  const layer = useRef<HTMLDivElement>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const refresh = () => setRevision((n) => n + 1);
    window.addEventListener('hinditype-spelling-change', refresh);
    return () =>
      window.removeEventListener('hinditype-spelling-change', refresh);
  }, []);
  useEffect(() => {
    const timer = setTimeout(
      () =>
        setSnapshot(
          mode === 'disabled'
            ? { text, issues: [] }
            : checkSpelling(text, loadPersonal()),
        ),
      250,
    );
    return () => clearTimeout(timer);
  }, [text, mode, revision]);
  const issues =
    mode !== 'disabled' && snapshot.text === text ? snapshot.issues : [];
  let offset = 0;
  const segments = issues.map((i) => {
    const before = text.slice(offset, i.start);
    offset = i.end;
    return (
      <span key={i.start}>
        {before}
        <span className={'spell-mark ' + i.category}>{i.word}</span>
      </span>
    );
  });
  return (
    <div className="spell-editor">
      <div
        ref={layer}
        className="spell-layer"
        aria-hidden="true"
        style={props.style}
      >
        {segments}
        {text.slice(offset)}
        {ghost && (
          <span data-ghost style={{ color: '#65857e', opacity: 0.78 }}>
            {ghost}
          </span>
        )}
        {'\n'}
      </div>
      <textarea
        {...props}
        ref={editorRef}
        onScroll={(e) => {
          if (layer.current) {
            layer.current.scrollTop = e.currentTarget.scrollTop;
            layer.current.scrollLeft = e.currentTarget.scrollLeft;
          }
          props.onScroll?.(e);
        }}
      />
    </div>
  );
}
