# アプリを強制終了 → 開き直しで記録が残るか
import glob,shutil,time,json,os,signal,subprocess
from playwright.sync_api import sync_playwright
exe=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0];U='http://localhost:8123/'
def run(P,wipe=None,finish=True,delay=0):
    shutil.rmtree(P,ignore_errors=True)
    with sync_playwright() as p:
        c=p.chromium.launch_persistent_context(P,executable_path=exe,viewport={'width':393,'height':793});g=c.new_page();g.goto(U);g.wait_for_selector('[data-a=today]')
        g.click('[data-a=today]')
        A=[]
        while True:
            s=json.loads(g.evaluate("localStorage['neko-eigo-session']||'null'"))
            if not s or s['i']>=len(s['q']):break
            q=s['q'][s['i']]
            if q['k']=='intro':g.click('.bot');continue
            if not finish and s['i']>=8:break
            g.click(f'[data-o="{q["id"]}"]');g.click('.fb .main')
        n=json.loads(g.evaluate("localStorage['neko-eigo-v1']"))['n'];code=g.evaluate("localStorage['neko-eigo-code']")
        time.sleep(delay)
        if wipe:g.evaluate(wipe);g.wait_for_timeout(200)
        subprocess.run(['pkill','-9','-f',P])
    time.sleep(1)
    with sync_playwright() as p:
        c=p.chromium.launch_persistent_context(P,executable_path=exe,viewport={'width':393,'height':793});g=c.new_page();g.goto(U);g.wait_for_selector('[data-a=today]')
        d=json.loads(g.evaluate("localStorage['neko-eigo-v1']"));r=(n,d['n'],len(d['hist']),json.loads(code)['c']==json.loads(g.evaluate("localStorage['neko-eigo-code']"))['c'],g.inner_text('[data-a=today]').split('\n')[-1]);c.close();return r
for d in(.1,.1,.1,.3,.3,.3,1,1):print('終わって',d,'秒後に強制終了',run('/tmp/k1',None,True,d))
print('localStorageだけ消えた',run('/tmp/k2',"localStorage.clear()",True,.5))
print('IndexedDBだけ消えた',run('/tmp/k3',"indexedDB.deleteDatabase('neko-eigo')",True,1.5))
print('途中で強制終了',run('/tmp/k4',None,False,.3))
