"""Generate Latin lookups into the sorted Hindi list. Rebuild when words.txt changes."""
import re
from pathlib import Path
base=Path(__file__).resolve().parents[1]/'public'
letters=dict(zip('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह', 'k kh g gh n ch chh j jh n t th d dh n t th d dh n p f b bh m y r l v sh sh s h'.split()))
vowels=dict(zip('अआइईउऊऋएऐओऔािीुूृेैोौंँः्','a a i i u u ri e ai o au a i i u u ri e ai o au n n h'.split()+['']))
def keys(w):
    full,short='',''
    w=w.replace('ज़','ज').replace('़','')
    for i,c in enumerate(w):
        if c in letters:
            full+=letters[c]
            short+=letters[c]
            if i+1<len(w) and w[i+1] in letters:full+='a'
        elif c in vowels:
            full+=vowels[c]
            short+=vowels[c]
        else:return []
    return {full,short}
rows=[]
for i,w in enumerate((base/'words.txt').read_text().splitlines()):
    if 3<=len(w)<=22:
        for k in keys(w):
            if len(k)>=3:rows.append(k+' '+str(i))
(base/'roman.txt').write_text('\n'.join(sorted(rows)))
print(len(rows))
