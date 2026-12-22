import {it} from 'vitest';
import {unicodeToKrutiDev,krutiDevToUnicode} from './index';
it('reports conversion timings',()=>{for(const n of [1000,10000,100000]){const s='मेरा भारत महान है। विद्यालय स्वतंत्रता '.repeat(n).slice(0,n);const start=performance.now();const r=unicodeToKrutiDev(s);const middle=performance.now();krutiDevToUnicode(r.text);console.log({characters:n,forwardMs:middle-start,reverseMs:performance.now()-middle})}});
