import { describe, it, expect } from 'vitest';
import { createDoc, validateDoc, templates } from './model';
describe('document model', () => {
  it('validates new documents', () => {
    const d = createDoc('Test', 'भारत English');
    expect(validateDoc(d)).toEqual(d);
  });
  it('rejects malformed backups', () => {
    expect(() => validateDoc({ id: 'x' })).toThrow();
  });
  it('rejects invalid revisions', () => {
    expect(() => validateDoc({ ...createDoc(), revision: -1 })).toThrow();
  });
  it('provides six templates', () =>
    expect(Object.keys(templates)).toHaveLength(6));
});
