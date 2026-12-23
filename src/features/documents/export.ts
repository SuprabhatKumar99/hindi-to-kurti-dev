import { Document, Packer, Paragraph, TextRun, AlignmentType } from 'docx';
import { unicodeToKrutiDev } from '../converter/engine';
import type { Doc } from './model';
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function word(doc: Doc, legacy: boolean): Promise<Blob> {
  const f = doc.format;
  const children = doc.text.split(/\r?\n/u).map((line) => {
    const result = legacy ? unicodeToKrutiDev(line) : null;
    if (result?.unsupportedCharacters.some(c => /[ऀ-ॿ]/u.test(c)))
      throw Error(
        'Unsupported characters: ' + result.unsupportedCharacters.join(' '),
      );
    const runs = result?.runs ?? [{ text: line, font: 'plain' }];
    return new Paragraph({
      alignment:
        AlignmentType[f.align.toUpperCase() as keyof typeof AlignmentType],
      spacing: { line: Math.round(f.line * 240), after: f.spacing * 20 },
      children: runs.map(
        (r) =>
          new TextRun({
            text: r.text,
            font: r.font === 'kruti' ? 'Kruti Dev 010' : f.font,
            size: f.size * 2,
            bold: f.bold,
            italics: f.italic,
            underline: f.underline ? {} : undefined,
          }),
      ),
    });
  });
  const margin = f.margin * 1440;
  return Packer.toBlob(
    new Document({
      sections: [
        {
          properties: {
            page: {
              size: {
                width: f.page === 'A4' ? 11906 : 12240,
                height: f.page === 'A4' ? 16838 : 15840,
              },
              margin: {
                top: margin,
                bottom: margin,
                left: margin,
                right: margin,
              },
            },
          },
          children,
        },
      ],
    }),
  );
}
