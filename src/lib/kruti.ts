export const defaultKruti = 'Kruti Dev 010';
export const bundled = [defaultKruti, 'Kruti Dev 011'];
export function isKruti(font: string) {
  return /^Kruti Dev \d{3}$/.test(font);
}
export function unicodeFont(font: string) {
  return isKruti(font) ? 'Mukta' : font;
}
