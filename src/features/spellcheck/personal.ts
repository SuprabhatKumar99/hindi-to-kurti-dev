const key='hinditype-spelling';
export function validatePersonal(value:unknown):string[]{if(!Array.isArray(value)||value.length>10000||value.some(w=>typeof w!=='string'||w.length>100||!/^\p{Script=Devanagari}+(?:[\u200c\u200d]\p{Script=Devanagari}+)*$/u.test(w)))throw Error('Invalid spelling dictionary');return [...new Set(value.map(w=>w.normalize('NFC')))];}
export function loadPersonal():string[]{try{return validatePersonal(JSON.parse(localStorage.getItem(key)??'[]'))}catch{return []}}
export function savePersonal(words:string[]){localStorage.setItem(key,JSON.stringify(validatePersonal(words)));window.dispatchEvent(new Event('hinditype-spelling-change'));}
