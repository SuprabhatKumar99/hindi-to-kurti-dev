import { defaultKruti, isKruti, unicodeFont } from '../../lib/kruti';
import { letterLines } from '../studio/proof';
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
export async function word(
  doc: Doc,
  legacy: boolean,
  office = false,
  legacyFont = defaultKruti,
): Promise<Blob> {
  const f = doc.format;
  const lines = office ? letterLines(doc.text) : doc.text.split(/\r?\n/u);
  const end = lines.findIndex((s) => /^विश्वासभाजन|^भवदीय/.test(s));
  const children = lines.map((line, i) => {
    const heading = office && i === 0;
    const closing = office && end >= 0 && i >= end;
    const subject = office && /^विषय/.test(line);
    const body = office && !closing && !subject && !heading && line.length > 65;
    const result = legacy ? unicodeToKrutiDev(line) : null;
    if (result?.unsupportedCharacters.some((c) => /[ऀ-ॿ]/u.test(c)))
      throw Error(
        'Unsupported characters: ' + result.unsupportedCharacters.join(' '),
      );
    const runs = result?.runs ?? [{ text: line, font: 'plain' }];
    return new Paragraph({
      alignment: heading
        ? AlignmentType.CENTER
        : closing
          ? AlignmentType.RIGHT
          : body
            ? AlignmentType.JUSTIFIED
            : AlignmentType[
                f.align.toUpperCase() as keyof typeof AlignmentType
              ],
      indent: body ? { firstLine: 640 } : undefined,
      keepNext: heading || subject,
      spacing: office
        ? { line: 270, after: 75, before: subject ? 125 : 0 }
        : { line: Math.round(f.line * 240), after: f.spacing * 20 },
      children: runs.map(
        (r) =>
          new TextRun({
            text: r.text,
            font:
              r.font === 'kruti'
                ? isKruti(legacyFont)
                  ? legacyFont
                  : defaultKruti
                : legacy
                  ? 'Arial'
                  : unicodeFont(f.font),
            size: office
              ? heading
                ? 34
                : r.font === 'kruti'
                  ? 30
                  : 24
              : f.size * 2,
            bold: heading || subject || f.bold,
            italics: f.italic,
            underline: heading || f.underline ? {} : undefined,
          }),
      ),
    });
  });
  const margin = (office ? 0.8 : f.margin) * 1440;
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
