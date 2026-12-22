import {describe,it,expect} from 'vitest';
import {unicodeToKrutiDev,krutiDevToUnicode} from './index';
describe('Independent published fixtures',()=>{
 for(const [unicode,legacy] of [['भारत','Hkkjr'],['विद्यालय','fo|ky;'],['हिन्दी','fgUnh'],['मेरा नाम','esjk uke'],['कार्यालय आदेश',"dk;kZy; vkns'k"]])it(unicode,()=>{expect(unicodeToKrutiDev(unicode).text).toBe(legacy);expect(krutiDevToUnicode(legacy).text).toBe(unicode)});
 it('empty',()=>expect(unicodeToKrutiDev('').text).toBe(''));
 it('mixed runs',()=>{const r=unicodeToKrutiDev('भारत https://example.com\n');expect(r.text).toBe('Hkkjr https://example.com\n');expect(r.runs[1].font).toBe('plain')});
 it('explicit literal reverse',()=>expect(krutiDevToUnicode('Hkkjr [[Word]]').text).toBe('भारत Word'));
 it('unsupported emoji',()=>expect(unicodeToKrutiDev('भारत 😀').unsupportedCharacters).toContain('😀'));
 for(const word of ['हिंदी','हिन्दी','हिंदी भाषा','भारत','नमस्ते','अध्यक्ष','विद्यालय','प्रार्थना','स्वतंत्रता','राष्ट्रीय','श्रद्धा','कृपया','मेरा भारत महान है।','आप कैसे हैं?'])it(`round trip ${word}`,()=>expect(krutiDevToUnicode(unicodeToKrutiDev(word).text).text.normalize('NFC')).toBe(word.normalize('NFC')));
});
