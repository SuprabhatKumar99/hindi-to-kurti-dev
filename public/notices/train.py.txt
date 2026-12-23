"""Build an offline lexicon and sparse language model from data/train.txt."""
from collections import defaultdict,Counter
from pathlib import Path
import json,re,unicodedata
def norm(s):return unicodedata.normalize('NFC',s)
rules=defaultdict(list)
cross=set()
for line in Path('data/hi_IN.aff').read_text(encoding='utf8').splitlines():
    fields=line.split()
    if not fields or fields[0] not in ('PFX','SFX'):continue
    if len(fields)==4:
        if fields[2]=='Y':cross.add(fields[1])
        continue
    kind,key,strip,add,cond=fields
    front=kind=='PFX'
    add,_,more=add.partition('/')
    rules[key].append((front,'' if strip=='0' else strip,'' if add=='0' else add,re.compile('^'+cond if front else cond+'$'),more))
def expand(word,flags,front=False):
    for flag in flags:
        for prefix,strip,add,condition,more in rules[flag]:
            if prefix!=front or not condition.search(word):continue
            if not (word.startswith(strip) if front else word.endswith(strip)):continue
            out=add+word[len(strip):] if front else word[:len(word)-len(strip)]+add
            yield out
            if front and flag in cross:yield from expand(out,[f for f in flags if f in cross])
            if not front:
                for f in more:
                    for p,s,a,c,_ in rules[f]:
                        if not p and out.endswith(s) and c.search(out):yield out[:len(out)-len(s)]+a
roots=set()
lex=set()
for line in Path('data/hi_IN.dic').read_text(encoding='utf8').splitlines()[1:]:
    if not line.strip():continue
    w,_,flags=line.split()[0].partition('/')
    roots.add(norm(w))
    for front in (True,False):lex.update(map(norm,expand(w,flags,front)))
lex.update(roots)
grams=defaultdict(Counter)
for line in Path('data/train.txt').read_text(encoding='utf8').splitlines():
    last=[]
    for word in norm(line).split():
        if not re.fullmatch('[ऀ-ॣॱ-ॿ]+',word):
            last=[]
            continue
        grams[''][word]+=1
        for n in range(1,min(2,len(last))+1):grams[' '.join(last[-n:])][word]+=1
        last.append(word)
print(len(roots),'roots',len(lex),'forms',*[sum(len(v) for k,v in grams.items() if len(k.split())==i) for i in range(3)])
Path('public/words.txt').write_text('\n'.join(sorted(lex)),encoding='utf8')
Path('public/grams.json').write_text(json.dumps(grams,ensure_ascii=False,separators=(',',':')),encoding='utf8')
