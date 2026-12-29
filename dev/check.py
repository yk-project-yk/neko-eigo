import json,subprocess,re,collections
from spellchecker import SpellChecker
D=json.loads(subprocess.check_output(['node','-e',"global.DATA=[];for(const i of[1,2,3])require('./app/data/j'+i+'.js');console.log(JSON.stringify(DATA))"]))
sp=SpellChecker();E=[];ids=set();seen={}
def words(t):return re.findall(r"[A-Za-z]+(?:'[a-z]+)?",t)
for L in D:
    ja=collections.defaultdict(list);g=[x['id'] for x in L['gram']];used=[i for t in L['themes'] for i in t['g']]
    if sorted(g)!=sorted(used):E.append(('文法の割当',g,used))
    nw=0
    for t in L['themes']:
        assert t['id'] not in ids;ids.add(t['id'])
        if len(t['w'])!=10:E.append(('語数',t['n']))
        jj=[w[2] for w in t['w']]
        if len(set(jj))!=len(jj):E.append(('同じ訳',t['n']))
        for w in t['w']:
            nw+=1
            assert len(w)==6
            if w[0] in seen:E.append(('単語重複',w[0],seen[w[0]],t['n']))
            seen[w[0]]=t['n'];ja[w[2]].append(w[0])
            if not re.search(r'\b'+re.escape(w[0])+r'\b',w[4],re.I):E.append(('例文に単語がない(穴埋め対象外)',w[0],w[4]))
            bad=sp.unknown([x.lower() for x in words(w[0]+' '+w[4])]);bad and E.append(('つづり?',w[0],bad))
            if w[4][-1] not in '.?!' or w[5][-1] not in '。？！' or '"' in w[4]:E.append(('文末',w))
            if not re.fullmatch(r'[ァ-ヶー ・]+',w[3]):E.append(('読み',w[3]))
    for k,v in ja.items():
        if len(v)>1:E.append(('レベル内で同じ訳',k,v))
    for x in L['gram']:
        if len(x['p'])!=3:E.append(('説明数',x['id']))
        ss=[q.get('s',q['a']) for q in x['q']]
        for i,q in enumerate(x['q']):
            if 'o' in q:
                if q['a'] not in q['o'] or len(set(q['o']))!=3 or q['s'].count('___')!=1:E.append(('選択肢',x['id'],i))
                full=q['s'].replace('___',q['a'])
            else:
                if q['a'].split(' ')[-1] not in '.?':E.append(('並べ替え末尾',x['id'],i))
                full=q['a']
            bad=sp.unknown([w.lower() for w in words(full)]);bad and E.append(('つづり?',x['id'],i,bad))
            if q['ja'][-1] not in '。？' :E.append(('文末',x['id'],i))
        if len(set(ss))!=len(ss):E.append(('文法重複',x['id']))
    print('中%d 単語%d 文法テーマ%d 文法問題%d テーマ%d'%(L['lv']+1,nw,len(g),sum(len(x['q']) for x in L['gram']),len(L['themes'])))
print(len(E));[print(*e) for e in E]
