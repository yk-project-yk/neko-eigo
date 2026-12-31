import json,glob,time
from playwright.sync_api import sync_playwright
U='http://localhost:8123/';A=open('audit2.js').read()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]);E=[]
    N=lambda q:json.loads(q.evaluate("localStorage['neko-eigo-v1']"))['n']
    I=lambda q:q.evaluate("()=>new Promise(ok=>{const r=indexedDB.open('neko-eigo');r.onsuccess=()=>{const g=r.result.transaction('kv').objectStore('kv').get('all');g.onsuccess=()=>ok(g.result.d.n)}})")
    _q=b.new_page();_q.goto(U);_q.wait_for_selector('[data-a=today]');ANS=_q.evaluate("Object.fromEntries(Object.entries(T.G).map(([k,v])=>[k,{a:v.a,o:v.o}]))");_q.close()
    def op(c):
        q=c.new_page();q.on('pageerror',lambda x:E.append(str(x)));q.goto(U);q.wait_for_selector('[data-a=today]');return q
    def lesson(q,part=99,start=True):
        if start:q.click('[data-a=today]')
        k=0
        while True:
            s=json.loads(q.evaluate("localStorage['neko-eigo-session']||'null'"))
            if not s or s['i']>=len(s['q']) or k>=part:break
            x=s['q'][s['i']];k+=1
            if x['k'] in('intro','p'):q.click('.bot');continue
            if x['k']=='g':
                g=ANS[x['id']]
                if g.get('o'):q.click(f'[data-o="{g["a"]}"]')
                else:
                    u=[]
                    for t in g['a'].split(' ')[:-1]:
                        j=next(j for j,y in enumerate(x['o']) if y==t and j not in u);u.append(j);q.click(f'[data-t="{j}"]')
                    q.click('#chk')
                q.click('.fb .main');continue
            q.click(f'[data-o="{x["id"]}"]');q.click('.fb .main')
        if part==99:q.click('main [data-tab=home]')
    def end(c,q,name,want):
        q.wait_for_timeout(300);n,i=N(q),I(q);q.close();z=op(c);m=N(z);print('OK' if (n,i,m)==(want,)*3 else 'NG',name,n,i,m)
    ctx=lambda:b.new_context(viewport={'width':414,'height':814})
    c=ctx();old=op(c);new=op(c);lesson(new);lesson(new);old.goto('about:blank');end(c,new,'古い画面を閉じる',2)
    c=ctx();old=op(c);new=op(c);lesson(new);lesson(new);old.click('nav [data-tab=set]');old.click('[data-set=goal][data-v="4"]');g=json.loads(old.evaluate("localStorage['neko-eigo-v1']"))['set']['goal'];end(c,new,f'古い画面で設定を変える(目標{g})',2)
    c=ctx();old=op(c);new=op(c);lesson(new);lesson(new);new.close();old.bring_to_front();old.wait_for_timeout(300);old.click('nav [data-tab=log]');print('古い画面の表示',old.inner_text('.nums').replace('\n',' '));old.click('nav [data-tab=home]');lesson(old);end(c,old,'古い画面で続ける',3)
    c=ctx();old=op(c);old.click('main [data-tab=pick]');old.click('[data-th=p1]');old.click('[data-les=p1-0]');lesson(old,7,False);s0=old.evaluate("localStorage['neko-eigo-session']")
    new=op(c);new.click('main [data-tab=pick]');new.click('[data-th=l0]');new.click('[data-les=l0-1]');lesson(new,99,False);new.close();old.evaluate("s=>localStorage.setItem('neko-eigo-session',s)",s0);lesson(old,99,False);h=[x['k'] for x in json.loads(old.evaluate("localStorage['neko-eigo-v1']"))['hist']];end(c,old,f'2画面で同時に勉強 {h}',2)
    # 通知(storageイベント)が届かなかった画面: iPhoneで止められていたタブを想定
    c=ctx();c.add_init_script("if(!window.name){window.name='x'};window.addEventListener('storage',e=>{if(window.__deaf)e.stopImmediatePropagation()},true)");old=op(c);old.evaluate("window.__deaf=1");new=op(c);lesson(new);lesson(new);old.goto('about:blank');end(c,new,'止まっていた画面を閉じる',2)
    c=ctx();c.add_init_script("window.addEventListener('storage',e=>{if(window.__deaf)e.stopImmediatePropagation()},true)");old=op(c);old.evaluate("window.__deaf=1");new=op(c);lesson(new);new.close();old.evaluate("document.dispatchEvent(new Event('visibilitychange'))");old.wait_for_timeout(200);lesson(old);end(c,old,'止まっていた画面に戻って続ける',2)
    # 記録を消す・もどす
    c=ctx();q=op(c);lesson(q);q.click('nav [data-tab=set]');q.click('[data-a=ask-reset]');q.click('[data-a=reset]');end(c,q,'記録を消す',0)
    # やめる
    c=ctx();q=op(c);q.click('[data-a=today]');q.click('.bot');q.click('[data-a=quit]');print('やめる',q.inner_text('.qt').replace('\n',' / '),q.evaluate(A));q.screenshot(path='q1.png');q.click('[data-a=quit-no]');print(q.query_selector('.qt'),q.is_visible('.bot'))
    lesson(q,6,False);q.click('[data-o]');q.click('[data-a=quit]',force=True);print('答えたあと',q.query_selector('.qt') is not None);q.click('[data-a=quit-yes]');print(q.inner_text('[data-a=today]').replace('\n',' '))
    for w,h,z in((393,793,1),(320,568,2),(440,894,1),(375,647,2)):
        c=b.new_context(viewport={'width':w,'height':h});q=op(c);q.click('nav [data-tab=set]');q.click(f'[data-set=size][data-v="{z}"]');q.click('nav [data-tab=log]');a1=q.evaluate(A);q.screenshot(path=f'q2_{w}.png')
        q.click('[data-rt="3"]');q.click('#rs2');q.wait_for_timeout(300);q.click('nav [data-tab=home]');q.click('[data-a=today]');q.click('.bot');q.click('[data-a=quit]');print(w,a1,q.evaluate(A))
    st=json.loads(q.evaluate("fetch('/_state').then(r=>r.text())"));print('報告',st['s']['報告'][-1]);print('エラー',E)
