import re,glob
from playwright.sync_api import sync_playwright
s=open('/home/claude/neko/app/app.js').read();a=s.index('const LV=');b=s.index('const catSvg=')
with sync_playwright() as p:
    br=p.chromium.launch(executable_path=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0])
    for z in(180,192,512):
        pg=br.new_page(viewport={'width':z,'height':z});pg.set_content('<body style="margin:0;background:#ffd02e"><div id=x></div>')
        pg.evaluate("([src,z])=>{const cat=new Function('D',src+';return cat')({n:0});document.querySelector('#x').innerHTML=`<svg width=${z} height=${z} viewBox='22 6 156 156'><circle cx='100' cy='92' r='74' fill='#ffe27a'/>${cat(2,'').replace(/<path class=\"tail\"[^>]*>/,'')}</svg>`}",[s[a:b],z])
        pg.screenshot(path=f'/home/claude/neko/app/icons/icon-{z}.png')
