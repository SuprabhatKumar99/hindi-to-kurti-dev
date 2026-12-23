import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
export const hintKey = new PluginKey<string>('inlineHint');
export const Ghost = Extension.create({
  name: 'inlineHint',
  addProseMirrorPlugins() {
    return [
      new Plugin<string>({
        key: hintKey,
        state: {
          init: () => '',
          apply(tr, prev) {
            return (
              tr.getMeta(hintKey) ??
              (tr.docChanged || tr.selectionSet ? '' : prev)
            );
          },
        },
        props: {
          decorations(state) {
            const hint = hintKey.getState(state);
            if (!hint || !state.selection.empty) return null;
            return DecorationSet.create(state.doc, [
              Decoration.widget(
                state.selection.from,
                () => {
                  const span = document.createElement('span');
                  span.className = 'inlineHint';
                  span.setAttribute('aria-hidden', 'true');
                  span.dataset.hint = hint;
                  return span;
                },
                { side: 1, key: hint, ignoreSelection: true },
              ),
            ]);
          },
        },
      }),
    ];
  },
});
