import { isKruti } from '../../lib/kruti';
import { blank } from './office';
import { Header, Footer, PageNumber, PageOrientation } from 'docx';
import { unicodeToKrutiDev } from '../converter/engine';
import type { JSONContent } from '@tiptap/react';
import {
  Table,
  TableRow,
  TableCell,
  ImageRun,
  WidthType,
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
} from 'docx';
import { download } from '../documents/export';
export async function exportWord(
  root: JSONContent,
  title: string,
  font: string,
  size: number,
  line: number,
  margin = 1,
  office = blank,
  returnOnly = false,
) {
  let children: (Paragraph | Table)[] = [];
  function add(node: JSONContent, prefix = '') {
    if (node.type === 'image') {
      const img = new Image();
      img.src = node.attrs?.src;
      const bytes = Uint8Array.from(atob(node.attrs?.src.split(',')[1]), (v) =>
        v.charCodeAt(0),
      );
      const ratio = images.get(node.attrs?.src) ?? 1;
      const width = Math.min(420, 560 * ratio);
      children.push(
        new Paragraph({
          children: [
            new ImageRun({
              data: bytes,
              type: node.attrs?.src.startsWith('data:image/png')
                ? 'png'
                : 'jpg',
              transformation: { width, height: width / ratio },
            }),
          ],
        }),
      );
      return;
    }
    if (node.type === 'table') {
      const rows = (node.content ?? []).map(
        (row) =>
          new TableRow({
            children: (row.content ?? []).map((cell) => {
              const parent = children;
              children = [];
              cell.content?.forEach((n) => add(n));
              const result = new TableCell({ children });
              children = parent;
              return result;
            }),
          }),
      );
      children.push(
        new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } }),
      );
      return;
    }
    if (
      node.type === 'codeBlock' ||
      node.type === 'paragraph' ||
      node.type === 'heading'
    ) {
      const heading = node.type === 'heading';
      const alignment =
        (
          {
            left: AlignmentType.LEFT,
            right: AlignmentType.RIGHT,
            center: AlignmentType.CENTER,
            justify: AlignmentType.JUSTIFIED,
          } as Record<
            string,
            (typeof AlignmentType)[keyof typeof AlignmentType]
          >
        )[node.attrs?.textAlign] ?? AlignmentType.LEFT;
      const runs = (node.content ?? []).flatMap((n) => {
        const has = (type: string) => n.marks?.some((m) => m.type === type);
        const style = n.marks?.find((m) => m.type === 'textStyle')?.attrs;
        const bold = heading || has('bold'),
          italics = has('italic'),
          points = Math.round(
            (parseInt(style?.fontSize) || (heading ? size * 1.45 : size)) * 1.5,
          );
        const legacy = isKruti(font);
        const converted = legacy && n.text ? unicodeToKrutiDev(n.text) : null;
        if (converted?.unsupportedCharacters.some((c) => /[ऀ-ॿ]/u.test(c)))
          throw Error(
            'Some Hindi characters cannot be encoded. Choose a Unicode font.',
          );
        return (converted?.runs ?? [{ text: n.text ?? '', font: 'plain' }]).map(
          (run) =>
            new TextRun({
              text: run.text,
              break: n.type === 'hardBreak' ? 1 : 0,
              font: legacy
                ? run.font === 'kruti'
                  ? font
                  : 'Arial'
                : (style?.fontFamily ?? font),
              size: points,
              sizeComplexScript: points,
              bold,
              boldComplexScript: bold,
              italics,
              italicsComplexScript: italics,
              underline: has('underline') ? {} : undefined,
              strike: has('strike'),
              color: style?.color?.replace('#', ''),
              highlight: has('highlight') ? 'yellow' : undefined,
            }),
        );
      });
      children.push(
        new Paragraph({
          alignment,
          indent: { firstLine: office.indent * 15 },
          tabStops: [{ type: 'left', position: office.tab * 110 }],
          spacing: { line: Math.round(240 * line), after: 120 },
          children: [new TextRun(prefix), ...runs],
        }),
      );
    } else
      node.content?.forEach((n, i) =>
        add(
          n,
          node.type === 'bulletList'
            ? '• '
            : node.type === 'orderedList'
              ? i + 1 + '. '
              : i === 0
                ? prefix
                : '',
        ),
      );
  }
  const images = new Map<string, number>();
  async function preload(n: JSONContent): Promise<void> {
    if (n.type === 'image') {
      const i = new Image();
      i.src = n.attrs?.src;
      await i.decode();
      images.set(i.src, i.width / i.height);
    }
    await Promise.all((n.content ?? []).map(preload));
  }
  await preload(root);
  add(root);
  const blob = await Packer.toBlob(
    new Document({
      sections: [
        {
          children,
          headers: {
            default: new Header({
              children: [
                new Paragraph({
                  text: office.header,
                  alignment: AlignmentType.CENTER,
                }),
              ],
            }),
          },
          footers: {
            default: new Footer({
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    new TextRun(office.footer + ' '),
                    ...(office.numbered
                      ? [new TextRun({ children: [PageNumber.CURRENT] })]
                      : []),
                  ],
                }),
              ],
            }),
          },
          properties: {
            page: {
              margin: {
                left: 1440 * margin,
                right: 1440 * margin,
                top: 1440 * margin,
                bottom: 1440 * margin,
              },
              size: {
                width: 11906,
                height: 16838,
                orientation: office.landscape
                  ? PageOrientation.LANDSCAPE
                  : PageOrientation.PORTRAIT,
              },
            },
          },
        },
      ],
    }),
  );
  if (!returnOnly) download(blob, title + '.docx');
  return blob;
}
