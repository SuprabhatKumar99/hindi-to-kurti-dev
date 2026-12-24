import { revise } from '../transliteration/engine/smart';
import {
  candidates,
  compositionAt,
  transliterate,
} from '../transliteration/engine';
import { repository } from '../transliteration/dictionary/repository';
import { settings, writeUsage } from '../intelligent-typing/preferences';
import type { EditorView } from '@tiptap/pm/view';
import type { ResolvedPos } from '@tiptap/pm/model';

export function romanAt(pos: ResolvedPos) {
  const line = pos.parent.textBetween(0, pos.parent.content.size, '', '\n');
  const token = compositionAt(line, pos.parentOffset);
  if (!token || token.end !== pos.parentOffset || token.word.length > 100)
    return null;
  return token.word;
}
export function optionsFor(word: string, left: string) {
  const prefs = repository.load();
  return candidates(word, prefs, left.slice(0, -word.length)).map(
    (c) => c.text,
  );
}
export function remember(word: string, choice: string, explicit: boolean) {
  if (!settings().learning || !choice || choice === word) return;
  void writeUsage(choice).catch(() => {});
  if (
    explicit &&
    candidates(word).some((c) => c.text === choice && c.source !== 'literal')
  ) {
    try {
      repository.save({ ...repository.load(), [word.toLowerCase()]: choice });
    } catch {
      /* session only */
    }
  }
}
export function commit(
  view: EditorView,
  separator: string,
  selected?: string,
  explicit = false,
) {
  const { state } = view,
    { $from, empty } = state.selection;
  if (!empty || view.composing) return false;
  const word = romanAt($from);
  if (!word) return false;
  const text =
    selected ??
    optionsFor(
      word,
      $from.parent.textBetween(0, $from.parentOffset, '', '\n'),
    )[0];
  const previous =
    $from.parent
      .textBetween(0, $from.parentOffset - word.length, '', ' ')
      .match(/काला\s+$/)?.[0] ?? '';
  const fixed =
    explicit || Object.hasOwn(repository.load(), 'kala')
      ? previous
      : revise(previous, text);
  const correcting = previous !== fixed;
  const tr = state.tr.insertText(
    (correcting ? fixed : '') + text + separator,
    $from.pos - word.length - (correcting ? previous.length : 0),
    $from.pos,
  );
  view.dispatch(tr.scrollIntoView());
  remember(word, text, explicit);
  if (settings().learning) {
    const prior = $from.parent
      .textBetween(0, $from.parentOffset - word.length)
      .trim()
      .split(/\s+/)
      .slice(-2);
    const phrase = [...prior, text].join(' ').trim();
    if (phrase.includes(' ') && phrase.length < 100 && /^[ऀ-ॿ ]+$/.test(phrase))
      void writeUsage(phrase).catch(() => {});
  }
  return true;
}

export function pasteHindi(text: string) {
  const prefs = repository.load();
  return text.replace(
    /\[\[([\s\S]*?)\]\]|[^\[]+|\[/gu,
    (part, protectedText) => {
      if (protectedText !== undefined) return protectedText;
      const adjusted = Object.hasOwn(prefs, 'hai')
        ? part
        : part.replace(
            /(^|\s)(hum|ham|aap|ve|हम|आप|वे)([ \t]+)hai(?=\s|[?!,।]|$)/giu,
            '$1$2$3हैं',
          );
      return transliterate(adjusted, prefs);
    },
  );
}
