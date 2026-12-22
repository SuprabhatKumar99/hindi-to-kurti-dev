export type Mode = 'phonetic' | 'unicode' | 'kruti';
export interface ConversionService { toUnicode(encoded:string):Promise<string>; toKruti(unicode:string):Promise<string> }
export interface TransliterationService { transliterate(input:string):Promise<string> }
export interface DocumentRecord { id:string; title:string; mode:Mode; text:string; updatedAt:string }
export interface DocumentStorage { load(id:string):Promise<DocumentRecord|null>; save(document:DocumentRecord):Promise<void>; list():Promise<DocumentRecord[]> }
export interface ExportService { exportWord(document:DocumentRecord):Promise<Blob> }
