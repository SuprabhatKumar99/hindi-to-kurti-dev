import {it,expect} from 'vitest';
import {validate} from '../features/transliteration/dictionary/repository';
import {createDoc,validateDoc} from '../features/documents/model';
it('rejects reserved dictionary keys',()=>{expect(()=>validate(JSON.parse('{"constructor":"क"}'))).toThrow()});
it('rejects oversized dictionary values',()=>{expect(()=>validate({a:'क'.repeat(201)})).toThrow()});
it('rejects oversized document text',()=>{expect(()=>validateDoc(createDoc('test','a'.repeat(2000001)))).toThrow()});
