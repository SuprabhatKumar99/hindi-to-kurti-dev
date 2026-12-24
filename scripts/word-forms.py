"""Build two independent sorted in-browser indexes. Do not include the evaluation set."""
import gzip,base64,re,json,unicodedata
from collections import defaultdict,Counter
from pathlib import Path
base=Path(__file__).resolve().parents[1]
dest=base/'src/features/transliteration/dictionary'
def pack(d,name):
 rows=[' '.join([k]+[w for w,n in d[k].most_common(6)]) for k in sorted(d)]
 buckets=defaultdict(list)
 for row in rows:buckets[row.split(' ')[0][:2]].append(row)
 with (dest/(name+'.txt')).open('w') as out:
  for key,items in buckets.items():
   body=gzip.compress(('\n'.join(items)).encode(),compresslevel=6,mtime=0)
   out.write(key+' '+base64.b64encode(body).decode()+'\n')
 print(name,len(rows),len(buckets))
def simple(s):
 return re.sub('a+','a',s.replace('w','v').replace('ee','i').replace('ii','i').replace('oo','u').replace('uu','u'))
data=defaultdict(Counter)
for line in (base/'data/dakshina/hi.translit.sampled.train.tsv').read_text().splitlines():
 h,r,n=line.split('\t')
 if re.fullmatch('[a-z]+',r) and re.fullmatch('[ऀ-ॿ]+',h):
  data[r][h]+=int(n)*5
  data[simple(r)][h]+=int(n)
pack(data,'attested')
data=defaultdict(Counter)
con=dict(zip('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह','k kh g gh n ch chh j jh n t th d dh n t th d dh n p f b bh m y r l v sh sh s h'.split()))
vow=dict(zip('अआइईउऊऋएऐओऔािीुूृेैोौंँः्','a aa i i u u ri e ai o au aa i i u u ri e ai o au n n h'.split()+['']))
freq=json.loads((base/'public/grams.json').read_text())['']
def forms(h):
 w=unicodedata.normalize('NFD',h).replace('़','').replace('क्ष','क्श').replace('ज्ञ','ग्य')
 full,short='',''
 for i,c in enumerate(w):
  if c in con:
   full+=con[c];short+=con[c]
   if i+1<len(w) and w[i+1] in con:
    full+='a'
    if i==0:short+='a'
  elif c in vow:
   full+=vow[c];short+=vow[c]
  else:return {}
 return {full:4,short:3,simple(full):2,simple(short):1}
for h in (base/'public/words.txt').read_text().splitlines():
 if not 2<=len(h)<=22:continue
 for k,bonus in forms(h).items():
  if len(k)>=3:data[k][h]=freq.get(h,0)*10+bonus
pack(data,'native')
