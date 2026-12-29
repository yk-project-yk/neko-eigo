import json,glob,time,urllib.request,sys
from playwright.sync_api import sync_playwright
U='http://localhost:8123/';A=open('audit2.js').read()
def get(p):return urllib.request.build_opener(urllib.request.ProxyHandler({})).open(U+p).read()
st=lambda:json.loads(get('_state'))
DEV=[('14Pro',393,793,34),('14ProMax',430,873,34),('17',402,812,34),('17ProMax',440,894,34),('SE',375,647,0),('Safari14Pro',393,660,0)]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]);bad={};N=[0];E=[]
    def mk(w,h,bot=0,top=0,size=1):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=1);pg=c.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
        cdp=c.new_cdp_session(pg);cdp.send('Emulation.setSafeAreaInsetsOverride',{'insets':{'top':top,'bottom':bot,'left':0,'right':0}})
        pg.goto(U);pg.wait_for_selector('[data-a=today]');pg.evaluate('document.fonts.ready')
        if size!=1:pg.click('nav [data-tab=set]');pg.click(f'[data-set=size][data-v="{size}"]');pg.click('nav [data-tab=home]')
        return c,pg,cdp
    D=lambda pg:{k:v for k,v in json.loads(pg.evaluate("localStorage['neko-eigo-v1']")).items() if k!='at'}
    def chk(pg,k,fit=None):
        N[0]+=1
        for x in pg.evaluate(A):bad.setdefault(x,k)
        if fit:
            r=pg.evaluate("s=>{const e=[...document.querySelectorAll(s)].pop().getBoundingClientRect(),n=document.querySelector('#nav');return e.bottom-(n.hidden?innerHeight:n.getBoundingClientRect().top)}",fit)
            if r>0:bad.setdefault(f'画面外 {fit}',(k,round(r)))
    def play(pg,k,wrong=0,fit=False):
        ids=[];n=0
        while True:
            s=json.loads(pg.evaluate("localStorage['neko-eigo-session']||'null'"))
            if not s or s['i']>=len(s['q']):break
            q=s['q'][s['i']];chk(pg,k+q['k'],{'intro':'.bot','p':'.bot','g':'.bot,.opts button'}.get(q['k'],'.opts button') if fit else None)
            if q['k'] in('intro','p'):pg.click('.bot');continue
            g=G.get(q['id']);good=n>=wrong;n+=1;q['id'] in ids or ids.append(q['id'])
            if g and not g.get('o'):
                a=g['a'].split(' ')[:-1];a=a if good else a[::-1];u=[]
                for t in a:
                    i=next(i for i,x in enumerate(q['o']) if x==t and i not in u);u.append(i);pg.click(f'[data-t="{i}"]')
                pg.click('#chk')
            else:
                a=g['a'] if g else q['id'];pg.click(f'[data-o="{a if good else next(x for x in q["o"] if x!=a)}"]')
            assert ('ok' in pg.get_attribute('.fb','class'))==good,q
            chk(pg,k+'fb','.fb .main' if fit else None);pg.click('.fb .main')
        chk(pg,k+'end','.bot' if fit else None);return ids
    # 1) 中1の全レッスン + 各画面
    c,pg,_=mk(393,793,34);G=pg.evaluate("T.G=Object.fromEntries(Object.entries(T.G).map(([k,v])=>[k,{a:v.a,o:v.o}]))")
    les=pg.evaluate("T.LES.map(l=>[l.T.id,l.id,l.T.lv])");print('全レッスン',len(les))
    chk(pg,'home','[data-a=today]')
    for i,(t,l,L) in enumerate(les):
        pg.click(f'main [data-lv="{L}"]')
        pg.click('main [data-tab=pick]');i==0 and chk(pg,'pick');pg.click(f'[data-th={t}]');chk(pg,'theme'+t);pg.click(f'[data-les="{l}"]');play(pg,l,1 if i%5==0 else 0,i<4);pg.click('main [data-tab=home]')
    d=D(pg);print('回数',d['n'],'単語',sum(k[0]=='w' for k in d['items']),'履歴',len(d['hist']))
    pg.click('nav [data-tab=log]');chk(pg,'log');pg.click('[data-a=wmore]');chk(pg,'wmore');pg.click('[data-a=wmore]');pg.click('[data-a=more]');chk(pg,'more');pg.click('nav [data-tab=set]');chk(pg,'set');pg.click('nav [data-tab=home]')
    # 2) ランダム: 1巡するまでかぶらない
    c2,p2,_=mk(393,793,34);seen=[];first=None
    for k in range(91):
        p2.click('[data-a=mixall]');x=play(p2,'mix',0);dup=set(x)&set(seen)
        if dup and first is None:first=k+1
        seen+=x;p2.click('main [data-tab=home]')
    print('ミックス91回 出題',len(seen),'種類',len(set(seen)),'最初のかぶり',first)
    # 3) 控え
    p2.wait_for_timeout(2500);s=st();code=json.loads(p2.evaluate("localStorage['neko-eigo-code']"));row=[r for r in s['s']['記録'] if r[0]==code['c']];print('控え',len(s['s']['記録'])-1,'件 回数',row[0][2],'文字数',sum(len(x) for x in row[0][3:]))
    p2.click('nav [data-tab=set]');chk(p2,'set2');p2.click('#cp');print(p2.inner_text('#cp'))
    c3,p3,_=mk(430,873,34);p3.click('nav [data-tab=set]');p3.fill('#code',code['c'].lower());p3.click('#rst');p3.wait_for_timeout(500);print(p3.inner_text('#msg'));assert D(p3)==D(p2),'復元不一致'
    p3.fill('#code','AAAA-BBBB-CCCC-DDDD');p3.click('#rst');p3.wait_for_timeout(400);print(p3.inner_text('#msg'))
    # 4) 報告: 電波なし→あとで送る
    get('_up?0');p3.click('nav [data-tab=log]');p3.click('[data-rt="1"]');p3.fill('#rx','=1+1 ボタンが小さい');p3.click('#rs2');p3.wait_for_timeout(300);chk(p3,'sent');print('ためた報告',len(json.loads(p3.evaluate("localStorage['neko-eigo-reports']"))))
    get('_up?1');p3.click('nav [data-tab=home]');p3.click('[data-a=mix]');p3.click('.opts button,[data-t]')
    p3.evaluate("dispatchEvent(new Event('online'))");p3.wait_for_timeout(800);s=st();print('報告',s['s']['報告'][-1],'メール',len(s['mails']),'残り',p3.evaluate("localStorage['neko-eigo-reports']"))
    # 古い控えで上書きしない
    r=p3.evaluate("async c=>{const d=JSON.stringify({v:1,n:1,i:[],f:{},y:{},h:[],e:{},t:{}});return (await fetch('/exec',{method:'POST',body:JSON.stringify({a:'save',c,n:1,d})})).json()}",code['c']);print('古い控え',r)
    big=p3.evaluate("async()=>{const o=JSON.parse(T.pack());o.pad='x'.repeat(120000);const d=JSON.stringify(o),c='ZZZZ-ZZZZ-ZZZZ-ZZZZ';const a=await(await fetch('/exec',{method:'POST',body:JSON.stringify({a:'save',c,n:o.n,d})})).json();const b=await(await fetch('/exec',{method:'POST',body:JSON.stringify({a:'load',c})})).json();return [a.ok,b.d===d]}");print('大きい控え',big)
    # 5) お試し版のコードを引き継ぐ
    old=p3.evaluate("btoa(JSON.stringify({items:{'w-egg':{s:2,d:'2027-01-05'},'g1-0':{s:0,d:'2026-12-30'}},done:{'l0-0':1,g1:1},days:{'2026-12-29':3},n:3,set:{size:1,kana:1,slow:1,lv:1}}))")
    c4,p4,_=mk(375,647);p4.click('nav [data-tab=set]');p4.fill('#code',old);p4.click('#rst');x=D(p4);print('お試し版から',p4.inner_text('#msg'),x['n'],x['done'])
    # 6) 端末別
    for name,w,h,bot in DEV:
        for z in(1,2):
            c5,p5,_=mk(w,h,bot,0,z);k=f'{name}/{z}/';fit=z==1
            chk(p5,k+'home','[data-a=today]' if fit else None);z==1 and p5.screenshot(path=f'd_{name}_home.png')
            for l in('p1-0','g1','p8-1','q14-0','r11-0','k9'):
                p5.click(f'main [data-lv="{dict(p=0,g=0,q=1,r=2,k=2)[l[0]]}"]');p5.click('main [data-tab=pick]');chk(p5,k+'pick');p5.click(f'[data-th={dict(g1="l0",k9="r9").get(l,l.split("-")[0])}]');p5.click(f'[data-les="{l}"]')
                if z==1 and l=='p1-0':p5.screenshot(path=f'd_{name}_intro.png')
                play(p5,k+l,1,fit);p5.click('main [data-tab=home]')
            p5.click('nav [data-tab=log]');chk(p5,k+'log');p5.click('nav [data-tab=set]');chk(p5,k+'set');c5.close()
    c8,p8,_=mk(393,793,34);p8.evaluate("localStorage['neko-eigo-session']=JSON.stringify({les:null,key:'rn2',q:[{k:'g',id:'k2-8',o:['I',\"haven't\",'yet','eaten','lunch']}],i:0,bad:[]})");p8.reload();p8.wait_for_selector('[data-a=today]');p8.click('[data-a=today]');[p8.click(f'[data-t="{i}"]') for i in range(5)];p8.click('#chk');print('別の正解',p8.get_attribute('.fb','class'))
    c6,p6,_=mk(393,852,34,110);chk(p6,'claude枠');p6.screenshot(path='d_top.png');p6.click('[data-a=today]');chk(p6,'claude枠L','.bot')
    # 7) 速さ (CPU 4分の1, 遅めの4G)
    for lab in('1回目','2回目'):
        if lab=='1回目':
            c7=b.new_context(viewport={'width':393,'height':793},has_touch=True,is_mobile=True);
        p7=c7.new_page();cd=c7.new_cdp_session(p7);cd.send('Emulation.setCPUThrottlingRate',{'rate':4});cd.send('Network.enable');cd.send('Network.emulateNetworkConditions',{'offline':lab=='2回目','latency':150,'downloadThroughput':200000,'uploadThroughput':90000})
        t=time.time();p7.goto(U,wait_until='commit');p7.wait_for_selector('[data-a=today]');print(lab,'開くまで',round((time.time()-t)*1000),'ms');p7.wait_for_timeout(4000)
        if lab=='1回目':print('SW',p7.evaluate("navigator.serviceWorker.controller!==null"),p7.evaluate("caches.keys()"));p7.close()
    M="s=>new Promise(r=>{const t=performance.now();document.querySelector(s).click();requestAnimationFrame(()=>setTimeout(()=>r(Math.round(performance.now()-t))))})"
    out={}
    for k,s in(('一覧','main [data-tab=pick]'),('テーマ','[data-th=l0]'),('開始','[data-les="l0-0"]'),('つぎへ','.bot'),('やめる','[data-a=quit]'),('きろく','nav [data-tab=log]'),('設定','nav [data-tab=set]')):out[k]=p7.evaluate(M,s)
    print('切り替えms',out)
    print('確認画面',N[0],'エラー',E,'問題',len(bad));[print(k,v) for k,v in list(bad.items())[:40]]
