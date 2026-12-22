import type {Preferences} from '../engine';
const key='hinditype-personal-v1';
export function validate(value:unknown):Preferences {if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Expected a JSON object');const result:Preferences=Object.create(null);for(const [r,h] of Object.entries(value)){if(!/^[a-z]+$/iu.test(r)||typeof h!=='string'||! /^[\u0900-\u097f\s]+$/u.test(h))throw new Error('Invalid dictionary entry');result[r.toLowerCase()]=h;}return result;}
export const repository={load():Preferences{try{return validate(JSON.parse(localStorage.getItem(key)??'{}'));}catch{return {}; }},save(value:Preferences){localStorage.setItem(key,JSON.stringify(validate(value)));window.dispatchEvent(new Event("hinditype-dictionary"));}};
