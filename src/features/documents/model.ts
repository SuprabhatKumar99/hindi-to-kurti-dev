import { validateOffice, type Office } from '../studio/office';
import type { Mode } from '../../types';
export interface Format {
  font: string;
  size: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right' | 'justify';
  line: number;
  spacing: number;
  margin: number;
  page: 'A4' | 'Letter';
}
export interface Doc {
  office?: Office;
  rich?: import('@tiptap/react').JSONContent;
  id: string;
  title: string;
  text: string;
  mode: Mode;
  format: Format;
  createdAt: string;
  updatedAt: string;
  favorite: boolean;
  deleted: boolean;
  revision: number;
  legacy?: string;
}
export const defaults: Format = {
  font: 'Nirmala UI',
  size: 14,
  bold: false,
  italic: false,
  underline: false,
  align: 'left',
  line: 1.5,
  spacing: 6,
  margin: 1,
  page: 'A4',
};
export function createDoc(title = 'Untitled document', text = ''): Doc {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title,
    text,
    mode: 'unicode',
    format: { ...defaults },
    createdAt: now,
    updatedAt: now,
    favorite: false,
    deleted: false,
    revision: 0,
  };
}
export function validateDoc(x: unknown): Doc {
  if (!x || typeof x !== 'object') throw Error('Invalid document');
  const d = x as Doc;
  const f = d.format;
  if (
    typeof d.id !== 'string' ||
    !d.id ||
    typeof d.title !== 'string' ||
    typeof d.text !== 'string' ||
    !['unicode', 'kruti', 'phonetic'].includes(d.mode) ||
    !Number.isSafeInteger(d.revision) ||
    d.revision < 0 ||
    typeof d.favorite !== 'boolean' ||
    typeof d.deleted !== 'boolean' ||
    typeof d.createdAt !== 'string' ||
    typeof d.updatedAt !== 'string' ||
    !Number.isFinite(Date.parse(d.createdAt)) ||
    !Number.isFinite(Date.parse(d.updatedAt)) ||
    !f ||
    typeof f.font !== 'string' ||
    !['left', 'center', 'right', 'justify'].includes(f.align) ||
    !['A4', 'Letter'].includes(f.page) ||
    ![f.size, f.line, f.spacing, f.margin].every(Number.isFinite) ||
    f.size < 8 ||
    f.size > 96 ||
    f.line < 1 ||
    f.line > 3 ||
    f.spacing < 0 ||
    f.spacing > 72 ||
    f.margin < 0.25 ||
    f.margin > 2 ||
    ![f.bold, f.italic, f.underline].every((v) => typeof v === 'boolean') ||
    (d.legacy !== undefined && typeof d.legacy !== 'string')
  )
    throw Error('Invalid document fields');
  if (
    d.id.length > 200 ||
    d.title.length > 500 ||
    d.text.length > 2000000 ||
    f.font.length > 200 ||
    (d.legacy?.length ?? 0) > 2000000
  )
    throw Error('Document exceeds limits');
  if (d.office !== undefined) validateOffice(d.office);
  if (d.rich) checkRich(d.rich);
  return { ...d, format: { ...f } };
}
export const templates: Record<string, string> = {
  'सामान्य आवेदन पत्र':
    'सेवा में,\n[अधिकारी का नाम]\n[पता]\nविषय: [विषय]\nमहोदय,\n[आवेदन का विवरण]\nदिनांक: [दिनांक]\nभवदीय,\n[नाम]',
  'अवकाश आवेदन पत्र':
    'सेवा में,\n[अधिकारी]\nविषय: अवकाश हेतु आवेदन\nकृपया मुझे [दिनांक] से [दिनांक] तक अवकाश प्रदान करें।\n[नाम]',
  'कार्यालय पत्र':
    'कार्यालय: [नाम]\nपत्र संख्या: [संख्या]\nदिनांक: [दिनांक]\nविषय: [विषय]\n[विवरण]',
  सूचना: 'सूचना\nदिनांक: [दिनांक]\n[सूचना का विवरण]\n[हस्ताक्षर]',
  'प्रमाण पत्र':
    'प्रमाण पत्र\nप्रमाणित किया जाता है कि [नाम] [विवरण]।\nदिनांक: [दिनांक]\n[हस्ताक्षर]',
  'सामान्य हिंदी दस्तावेज़': '',
};
function checkRich(n: import('@tiptap/react').JSONContent, depth = 0) {
  if (
    depth > 32 ||
    !n ||
    ![
      'doc',
      'table',
      'tableRow',
      'tableHeader',
      'tableCell',
      'image',
      'paragraph',
      'text',
      'hardBreak',
      'heading',
      'blockquote',
      'bulletList',
      'orderedList',
      'listItem',
      'horizontalRule',
      'codeBlock',
    ].includes(n.type ?? '') ||
    (depth === 0 && n.type !== 'doc') ||
    (n.type === 'text' && typeof n.text !== 'string')
  )
    throw Error('Invalid rich text');
  if (
    n.type === 'image' &&
    (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(
      n.attrs?.src ?? '',
    ) ||
      n.attrs?.src.length > 3000000)
  )
    throw Error('Invalid image');
  if (
    n.attrs &&
    Object.values(n.attrs).some(
      (v) =>
        typeof v === 'object' &&
        v !== null &&
        !(Array.isArray(v) && v.every(Number.isFinite)),
    )
  )
    throw Error('Invalid attributes');
  for (const mark of n.marks ?? []) {
    if (
      ![
        'bold',
        'italic',
        'underline',
        'strike',
        'textStyle',
        'highlight',
        'code',
      ].includes(mark.type)
    )
      throw Error('Invalid formatting');
    const a = mark.attrs;
    if (
      (a?.fontSize && !/^\d{1,2}px$/.test(a.fontSize)) ||
      (a?.color && !/^#[a-f0-9]{6}$/i.test(a.color)) ||
      (a?.fontFamily && !/^[\w -]{1,60}$/.test(a.fontFamily))
    )
      throw Error('Invalid style');
  }
  if (
    n.attrs?.textAlign &&
    !['center', 'left', 'right', 'justify'].includes(n.attrs.textAlign)
  )
    throw Error('Invalid alignment');
  for (const child of n.content ?? []) checkRich(child, depth + 1);
}
