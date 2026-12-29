import re,hashlib,subprocess,os,glob,json
from fontTools import subset
from fontTools.ttLib import TTFont
os.chdir('/home/claude/neko')
m=open('mock/index.html').read()
a=m.index("const ICO=");b=m.index("const snd=");c=m.index("const PAW=");d=m.index("// ===== 画面 =====")
art=m[a:b]+m[c:d]
s=open('app.src.js').read().replace('//@ART',art.strip()).replace("const esc=t=>t.replace(/\\b(\\w+)\\b/g,'$1');\n",'')
open('app/app.js','w').write(s)
# 使う文字だけのフォントを作る
txt=''.join(open(f).read() for f in ['app/app.js','app/index.html']+glob.glob('app/data/*.js'))
chars=''.join(sorted(set(txt)|set('0123456789:/.,!?+-（）「」・　'+''.join(map(chr,range(32,127))))))
os.makedirs('app/fonts',exist_ok=True);old=open('fchars.txt').read() if os.path.exists('fchars.txt') else ''
if old!=chars or not os.path.exists('app/fonts/zmg-900.woff2'):
    from fontTools.merge import Merger
    for w in(500,700,900):
        src=f'fsrc/package/files/zen-maru-gothic-japanese-{w}-normal.woff2';f=TTFont(src)
        cm=set(f.getBestCmap());miss=[x for x in chars if ord(x) not in cm]
        lat=TTFont(f'fsrc/package/files/zen-maru-gothic-latin-{w}-normal.woff2');lc=set(lat.getBestCmap())
        if w==500:print('日本語フォントにない文字',''.join(x for x in miss if ord(x)<0x1f000 and x not in '\n\t')[:200],'| うちラテン側',sum(ord(x) in lc for x in miss))
        o=subset.Options();o.flavor='woff2';o.layout_features=['kern','palt'];o.hinting=False
        z=subset.Subsetter(o);z.populate(text=chars);z.subset(f);f.flavor='woff2';f.save(f'app/fonts/zmg-{w}.woff2')
    open('fchars.txt','w').write(chars)
files=[f for f in sorted(glob.glob('app/**/*',recursive=True)) if os.path.isfile(f) and not f.endswith('sw.js')]
h=hashlib.sha256(b''.join(open(f,'rb').read() for f in files)).hexdigest()[:10]
sw=open('app/sw.js').read();sw=re.sub(r"const V='neko-eigo-\w+'",f"const V='neko-eigo-{h}'",sw);open('app/sw.js','w').write(sw)
print(h);print(subprocess.check_output('du -b app/fonts/* app/*.js app/style.css app/data/*',shell=True,text=True))
