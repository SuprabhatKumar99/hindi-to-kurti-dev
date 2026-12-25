import { useKruti } from '../../components/KrutiFonts';
import { useState, useRef, useEffect } from 'react';
import { unicodeToKrutiDev } from '../converter/engine';
import { Keyboard } from './Keyboard';
import { instructions, editSelection } from './keys';
import { useHistory } from '../../hooks/useHistory';
export function Reference() {
  const [input, setInput] = useState('हिन्दी'),
    [step, setStep] = useState(0),
    [auto, setAuto] = useState(false);
  const { font, picker } = useKruti();
  const history = useHistory('');
  const ref = useRef<HTMLTextAreaElement>(null);
  const result = unicodeToKrutiDev(input);
  const sequence = instructions(result.text);
  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(
      () => setStep((s) => Math.min(s + 1, sequence.length)),
      800,
    );
    return () => clearInterval(timer);
  }, [auto, sequence.length]);
  const insert = (key: string) => {
    const el = ref.current;
    if (!el) return;
    const next = editSelection(
      history.value,
      el.selectionStart,
      el.selectionEnd,
      key,
    );
    history.change(next.text);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(next.cursor, next.cursor);
    });
  };
  return (
    <section className="placeholder">
      <h1>Keyboard reference</h1>
      <p>
        Legacy glyph entry order, not logical Unicode order. Conversion engine
        remains unverified.
      </p>
      <label>
        Hindi lookup
        <textarea
          className="phase4input"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setStep(0);
          }}
        />
      </label>
      <p>
        Encoded sequence: <code>{result.text}</code>
      </p>
      <p role="status">
        {result.warnings.join(' ')} {result.unsupportedCharacters.join(' ')}
      </p>
      <div className="keyrow">
        {sequence.map((k, i) => (
          <button
            className={'tool ' + (step === i ? 'keyactive' : '')}
            key={i}
            onClick={() => setStep(i)}
          >
            {i + 1}. {k.shift ? 'Shift + ' : ''}
            {k.code ?? 'No direct US key'} ({JSON.stringify(k.char)})
          </button>
        ))}
      </div>
      <div className="toolbar">
        <button
          className="tool"
          onClick={() => setStep((s) => Math.min(s + 1, sequence.length))}
        >
          Next key
        </button>
        <button className="tool" onClick={() => setStep(0)}>
          Restart
        </button>
        <label>
          <input
            type="checkbox"
            checked={auto}
            onChange={(e) => setAuto(e.target.checked)}
          />{' '}
          Automatic progression
        </label>
      </div>
      {picker}
      <Keyboard
        insert={insert}
        highlight={sequence[step]?.code}
        fontFamily={JSON.stringify(font)}
      />
      <label>
        Try encoded typing
        <textarea
          className="phase4input"
          ref={ref}
          value={history.value}
          onChange={(e) => history.change(e.target.value)}
        />
      </label>
      <div className="toolbar">
        <button
          className="tool"
          disabled={!history.canUndo}
          onClick={history.undo}
        >
          Undo
        </button>
        <button
          className="tool"
          disabled={!history.canRedo}
          onClick={history.redo}
        >
          Redo
        </button>
      </div>
      {font && (
        <p style={{ fontFamily: JSON.stringify(font), fontSize: 28 }}>
          {history.value}
        </p>
      )}
    </section>
  );
}
