export type Office = {
  header: string;
  footer: string;
  watermark: string;
  numbered: boolean;
  landscape: boolean;
  indent: number;
  tab: number;
  notes: string[];
  baseline?: string;
};
export const blank: Office = {
  header: '',
  footer: '',
  watermark: '',
  numbered: false,
  landscape: false,
  indent: 0,
  tab: 4,
  notes: [],
};
export function validateOffice(x: Office) {
  if (
    !x ||
    [x.header, x.footer, x.watermark].some(
      (s) => typeof s !== 'string' || s.length > 400,
    ) ||
    typeof x.numbered !== 'boolean' ||
    typeof x.landscape !== 'boolean' ||
    ![0, 16, 32, 48, 64].includes(x.indent) ||
    ![2, 4, 6, 8].includes(x.tab) ||
    !Array.isArray(x.notes) ||
    x.notes.length > 100 ||
    x.notes.some((s) => typeof s !== 'string' || s.length > 1000) ||
    (x.baseline !== undefined &&
      (typeof x.baseline !== 'string' || x.baseline.length > 200000))
  )
    throw Error('Invalid office settings');
  return x;
}
export function mergeBody(body: string, fields: string[], row: string[]) {
  if (!/\{\{[^{}]+\}\}/u.test(body))
    throw Error('Add a {{field}} in your draft first.');
  return body.replace(/\{\{([^{}]+)\}\}/gu, (_, name: string) => {
    const index = fields.indexOf(name.trim());
    if (index === -1) throw Error('Missing column ' + name);
    return row[index] ?? '';
  });
}
