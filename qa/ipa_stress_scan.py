import re,glob,html,collections
V=set("aeiouɪʊɛæəʌɔɑɜɒ")
legal2={'pl','pr','bl','br','tr','dr','kl','kr','gl','gr','fl','fr','θr','ʃr','sp','st','sk','sm','sn','sl','sw','tw','dw','kw','gw','pj','bj','tj','dj','kj','gj','mj','nj','fj','vj','hj','lj','sj','θw','ʃm','ʃn','ʃl','ʃw','vw'}
cons="pbtdkgfvθðszʃʒhmnŋlrjwʧʤ"
def norm(s): return s.replace('tʃ','ʧ').replace('dʒ','ʤ').replace('ɡ','g')
def onset(after):
    o=''
    for ch in after:
        if ch in cons: o+=ch
        elif ch=='ː': continue
        else: break
    return o
bad=collections.OrderedDict(); total=set()
for f in sorted(glob.glob('articles/*/index.html')):
    t=open(f,encoding='utf-8').read()
    for term,p in re.findall(r'data-term="([^"]*)"[^>]*?data-pronunciation="([^"]*)"',t):
        term=html.unescape(term); total.add((f[9:11],term))
        for w in norm(p).split():
            for m in re.finditer('[ˈˌ]',w):
                o=onset(w[m.end():])
                if len(o)>=2 and not (o in legal2 or (len(o)==3 and o[0]=='s' and o[1:] in legal2)) or o=='ŋ':
                    bad[(f[9:11],term)]=p
print('terms with pron:',len(total),'suspicious:',len(bad))
by=collections.Counter(k[0] for k in bad)
print(dict(sorted(by.items())))
for k,v in list(bad.items()): 
    if k[0]=='10': print(k,v)
import random; print('--- samples other articles');
for k,v in [x for x in bad.items() if x[0][0]!='10'][:25]: print(k,v)
