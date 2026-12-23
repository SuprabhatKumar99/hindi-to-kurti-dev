import {toKruti,toUnicode,convertWithReport} from '@kovapdf/krutidev-unicode';
export interface ConversionRun {text:string; font:'kruti'|'plain'}
export interface ConversionResult {text:string; warnings:string[]; unsupportedCharacters:string[]; ambiguousConversions:string[]; runs:ConversionRun[]}
// Explicit run boundary: only Devanagari and danda are encoded in forward mode.
const hindi=/[\u0900-\u097f]+/gu;
export function unicodeToKrutiDev(input:string):ConversionResult {
 const runs:ConversionRun[]=[]; const unknown=new Set<string>(); let end=0;
 for(const match of input.matchAll(hindi)){
  const i=match.index!; if(i>end)runs.push({text:input.slice(end,i),font:'plain'});
  const source=match[0].normalize('NFC'); const encoded=toKruti(source);
  for(const c of encoded)if(/[\u0900-\u097f]/u.test(c))unknown.add(c);
  runs.push({text:encoded,font:'kruti'});end=i+match[0].length;
 }
 if(end<input.length)runs.push({text:input.slice(end),font:'plain'});
 for(const c of input)if(!/[\u0900-\u097f\x20-\x7e\s]/u.test(c))unknown.add(c);
 const mixed=runs.some(r=>r.font==='plain'&&/\S/u.test(r.text));
 return {text:runs.map(r=>r.text).join(''),runs,unsupportedCharacters:[...unknown],warnings:[...(mixed?['Mixed text: apply Kruti Dev only to Hindi runs in Word; plain text copy loses font boundaries.']:[]),...(unknown.size?['Unmapped or unverified symbols preserved; inspect before use.']:[])],ambiguousConversions:mixed?['Plain Latin and legacy codes overlap; raw output cannot recover font runs.']:[]};
}
// Reverse input is explicitly legacy by default. [[...]] marks literal text.
export function krutiDevToUnicode(input:string):ConversionResult {
 const runs:ConversionRun[]=[];const unknown=new Set<string>();const warnings:string[]=[];
 for(const part of input.split(/(\[\[[\s\S]*?\]\])/u)){
  if(!part)continue;
  if(part.startsWith('[[')&&part.endsWith(']]')){runs.push({text:part.slice(2,-2),font:'plain'});continue;}
  const report=convertWithReport(part,'kruti-to-unicode',{keepEnglish:false});
  const question=part.match(/\?(?=\s*$)/u);
  const converted=question?toUnicode(part.slice(0,question.index),{keepEnglish:false})+part.slice(question.index):toUnicode(part,{keepEnglish:false});
  // Report shape is upstream-owned; retain textual diagnostics without assuming item schema.
  for(const item of report.unknown ?? [])unknown.add(typeof item==='string'?item:JSON.stringify(item));
  runs.push({text:converted,font:'plain'});
 }
 if(input.includes('[[')&&!input.includes(']]'))warnings.push('Unclosed literal marker; inspect conversion.');
 if(unknown.size)warnings.push('Upstream reported unknown input; inspect output.');
 return {text:runs.map(r=>r.text).join(''),runs,warnings,unsupportedCharacters:[...unknown],ambiguousConversions:input?['Unmarked Latin text is interpreted as legacy Hindi. Wrap English, URLs and email in [[...]]. Digits and punctuation may be ambiguous.']:[]};
}
