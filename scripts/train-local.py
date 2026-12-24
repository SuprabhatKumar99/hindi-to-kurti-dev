"""Fit a context-dependent character transducer from the training partition only."""
from collections import defaultdict,Counter
from pathlib import Path
import json,math,re
base=Path(__file__).resolve().parents[1]
rows=[]
for l in (base/'data/dakshina/hi.translit.sampled.train.tsv').read_text().splitlines():
 h,r,n=l.split('\t')
 if re.fullmatch('[a-z]{2,23}',r) and re.fullmatch('[ऀ-ॿ]+',h):rows.append((r,h,int(n)))
seed={}
for pairs in ['क:k ख:kh ग:g घ:gh ङ:n च:ch छ:chh ज:j झ:jh ञ:n ट:t ठ:th ड:d ढ:dh ण:n त:t थ:th द:d ध:dh न:n प:p फ:f ब:b भ:bh म:m य:y र:r ल:l व:v श:sh ष:sh स:s ह:h ं:n ँ:n','अ:a आ:a इ:i ई:i उ:u ऊ:u ऋ:ri ए:e ऐ:ai ओ:o औ:au ा:a ि:i ी:i ु:u ू:u ृ:ri े:e ै:ai ो:o ौ:au ्:']:
 for item in pairs.split():
  a,b=item.split(':');seed[a]=b
def align(r,h,cost):
 # Roman positions emit up to two Hindi codepoints.
 prev={0:(0,[])}
 for i,x in enumerate(r):
  nxt={}
  for j,(score,path) in prev.items():
   for k in range(max(j,len(h)-2*(len(r)-i-1)),min(len(h),j+2)+1):
    y=h[j:k]
    prior=(0 if seed.get(y,'?')[:1]==x else 1 if not y and x in 'ahieou' else 2 if y.endswith('्') and seed.get(y[0],'?')[:1]==x else 4+len(y))
    s=score+cost.get((x,y),prior+ (7 if cost else 0))
    if k not in nxt or s<nxt[k][0]:nxt[k]=(s,path+[y])
  prev=nxt
 return prev.get(len(h),(0,[]))[1]
cost={}
for epoch in range(3):
 pairs=Counter();tot=Counter();model=defaultdict(Counter)
 for r,h,n in rows:
  path=align(r,h,cost)
  pad='^^'+r+'$$'
  for i,(x,y) in enumerate(zip(r,path)):
   pairs[x,y]+=n;tot[x]+=n
   if epoch==2:
    for l,t in [(2,2),(1,2),(2,1),(1,1),(0,1),(1,0),(0,0)]:
     model[str(l)+pad[i+2-l:i+3+t]][y]+=n
 cost={k:-math.log(v/tot[k[0]]) for k,v in pairs.items()}
out={k:[w for w,_ in v.most_common(2)] for k,v in model.items() if sum(v.values())>=3}
(base/'src/features/transliteration/dictionary/model.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
print(len(rows),len(out))
