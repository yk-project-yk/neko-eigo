/* ねこと英語 本体。問題は data/、公開先の設定は config.js */
(()=>{
'use strict';
const $=s=>document.querySelector(s),app=$('#app'),nav=$('#nav');
const store=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const clean0=(v,m)=>Number.isInteger(v)&&v>=0&&v<=m;

// ===== 教材を読みこむ =====
const NM=['中1','中2','中3'],W={},G={},GR={},THEMES=[],LES=[];
for(const L of DATA){
  for(const g of L.gram)GR[g.id]=g;
  for(const t of L.themes){
    const T={id:t.id,n:t.n,lv:L.lv,les:[],w:t.w.map(a=>'w-'+a[0]),pic:(t.w.find(a=>a[1])||t.w[0])[1]||'語'};THEMES.push(T);
    for(const a of t.w){const id='w-'+a[0];W[id]={id,T,en:a[0],pic:a[1],ja:a[2],kana:a[3],ex:a[4],exj:a[5]};
      const m=a[4].match(new RegExp('\\b'+a[0].replace(/[^\w ]/g,'')+'\\b','i'));if(m)W[id].gap=a[4].slice(0,m.index)+'___'+a[4].slice(m.index+m[0].length)}
    for(let h=0;h*5<t.w.length;h++){const ws=t.w.slice(h*5,h*5+5),l={id:`${t.id}-${h}`,T,n:`${t.n}の単語 ${h+1}`,sub:ws.map(x=>x[2]).join('・'),pic:(ws.find(x=>x[1])||ws[0])[1]||'語',w:ws.map(x=>'w-'+x[0])};LES.push(l);T.les.push(l)}
    for(const gid of t.g){const g=GR[gid],l={id:gid,T,n:g.n,sub:'文法　'+g.sub,pic:'文',g};LES.push(l);T.les.push(l);g.q.forEach((q,k)=>G[gid+'-'+k]={...q,id:gid+'-'+k,T})}
  }
}
const lesOf=Object.fromEntries(LES.map(l=>[l.id,l])),ALL=[...Object.keys(W),...Object.keys(G)];
const lvOf=id=>(W[id]||G[id]).T.lv;

// ===== 日付 =====
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=(p=0)=>{const d=new Date();return ymd(new Date(d.getFullYear(),d.getMonth(),d.getDate()+p))};
const hm=(d=new Date())=>{return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const DATE=/^\d{4}-\d\d-\d\d$/,TIME=/^\d\d:\d\d$/;
const md=d=>{const x=new Date(d+'T00:00');return`${x.getMonth()+1}/${x.getDate()}（${'日月火水木金土'[x.getDay()]}）`};
const week=()=>{const w=(new Date().getDay()+6)%7;return Array.from({length:7},(_,i)=>today(i-w))};

// ===== 記録 =====
const KEY='neko-eigo-v1',SKEY='neko-eigo-session',CKEY='neko-eigo-code',RKEY='neko-eigo-reports';
const KEYS=new Set([...LES.map(l=>l.id),'rv0','rv1','rv2','rn0','rn1','rn2','rnm']);
const kname=k=>lesOf[k]?[NM[lesOf[k].T.lv],lesOf[k].n]:k==='rnm'?['全部','ランダム10問']:[NM[+k[2]],k[1]==='v'?'復習':'ランダム10問'];
function clean(o){ // 保存データや控えは、決まった形だけを受け取る
  const r={items:{},done:{},days:{},n:0,hist:[],seen:{},set:{size:1,kana:1,slow:1,lv:0,goal:3}};
  if(!o||typeof o!=='object')return r;
  for(const[k,v]of Object.entries(o.items||{}))if((W[k]||G[k])&&v&&clean0(v.s,3)&&DATE.test(v.d)){r.items[k]={s:v.s,d:v.d};if(clean0(v.k,3))r.items[k].k=v.k}
  for(const[k,v]of Object.entries(o.done||{}))if(lesOf[k]&&clean0(v,1e6))r.done[k]=v;
  for(const[k,v]of Object.entries(o.days||{}))if(DATE.test(k)&&clean0(v,1e4))r.days[k]=v;
  for(const[k,v]of Object.entries(o.seen||{}))if((W[k]||G[k])&&clean0(v,1e9))r.seen[k]=v;
  if(clean0(o.n,1e6))r.n=o.n;
  if(Array.isArray(o.hist))r.hist=o.hist.filter(h=>h&&DATE.test(h.d)&&TIME.test(h.t)&&KEYS.has(h.k)&&clean0(h.ok,99)&&clean0(h.all,99)).slice(-500).map(({d,t,k,ok,all})=>({d,t,k,ok,all}));
  for(const[k,m]of[['size',2],['kana',1],['slow',1],['lv',2],['goal',7]])if(clean0(o.set?.[k],m))r.set[k]=o.set[k];
  if(!r.set.goal)r.set.goal=3;
  return r;
}
const idb=new Promise(ok=>{try{const q=indexedDB.open('neko-eigo',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=q.onblocked=()=>ok(null)}catch{ok(null)}});
const idbGet=()=>idb.then(db=>db&&new Promise(ok=>{try{const q=db.transaction('kv').objectStore('kv').get('all');q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)}catch{ok(null)}})).catch(()=>null);
const idbPut=v=>idb.then(db=>{if(db)try{const t=db.transaction('kv','readwrite',{durability:'strict'}).objectStore('kv'),q=t.get('all');q.onsuccess=()=>{if(!((q.result?.d?.at||0)>v.d.at))t.put(v,'all')}}catch{}}).catch(()=>{}); // もっと新しい記録があれば、上書きしない
let D=clean(load(KEY)),savedAt=load(KEY)?.at||0,S=null,tab='home',th=null,keep=true,cnt=Math.max(0,...Object.values(D.seen));
const save=()=>{savedAt=Math.max(Date.now(),savedAt+1);keep=store(KEY,{...D,at:savedAt});snap()};
const snap=()=>idbPut({d:{...D,at:savedAt},c:C,s:load(SKEY)}),ses=v=>{store(SKEY,v);snap()},keepC=()=>{store(CKEY,C);snap()};
// ほかの画面（2つ目のタブなど）で進んだ記録があれば、そちらに合わせる
let dirty=false;
function pull(){
  dirty=false;const v=load(KEY);if(!v||!((v.at||0)>savedAt))return false;
  D=clean(v);savedAt=v.at;cnt=Math.max(0,...Object.values(D.seen));const c=load(CKEY);if(okC(c))C=c;look();return true;
}
const idle=()=>!S&&app.className===''&&!$('#rx')?.value&&!$('#code')?.value;
function fresher(){if(pull()&&idle()){const y=scrollY;draw(false);scrollTo(0,y)}}
const look=()=>document.documentElement.style.fontSize=[17,19,22][D.set.size]+'px';
const due=(L=D.set.lv)=>Object.keys(D.items).filter(k=>D.items[k].s<3&&D.items[k].d<=today()&&lvOf(k)===L).sort((a,b)=>D.items[a].d<D.items[b].d?-1:1);
const nextLes=()=>LES.find(l=>l.T.lv===D.set.lv&&!D.done[l.id]);

// ===== 控え（バックアップ）と報告: GASへ。失敗しても学習は止めない =====
const ONLINE=/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(CONFIG.GAS_URL)||/^http:\/\/localhost[:/]/.test(CONFIG.GAS_URL);
const AB='ABCDEFGHJKMNPQRSTVWXYZ23456789',CODE=/^[A-HJKMNP-TV-Z2-9]{4}(-[A-HJKMNP-TV-Z2-9]{4}){3}$/;
const newCode=()=>{const a=[];while(a.length<16){const v=crypto.getRandomValues(new Uint8Array(1))[0];if(v<240)a.push(AB[v%30])}return a.join('').match(/.{4}/g).join('-')};
let C=load(CKEY);const okC=c=>c&&CODE.test(c.c);
const pack=()=>JSON.stringify({v:1,i:Object.entries(D.items).map(([k,v])=>[k,v.s,v.d,v.k??-1]),f:D.done,y:D.days,n:D.n,h:D.hist.map(h=>[h.d,h.t,h.k,h.ok,h.all]),e:D.seen,t:D.set});
const unpack=s=>{const o=JSON.parse(s);if(o.v!==1)return o;return{items:Object.fromEntries(o.i.map(([k,s,d,t])=>[k,{s,d,k:t}])),done:o.f,days:o.y,n:o.n,hist:o.h.map(([d,t,k,ok,all])=>({d,t,k,ok,all})),seen:o.e,set:o.t}};
async function call(o){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);
  try{const r=await fetch(CONFIG.GAS_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o),signal:c.signal});return await r.json()}finally{clearTimeout(t)}
}
let busy=false;
async function sync(){ // 終わったあとや開いたときに、裏で送る
  if(!ONLINE||busy||navigator.onLine===false)return;busy=true;pull();
  try{
    if(D.n>C.n){const code=C.c,n=D.n,r=await call({a:'save',c:code,n,d:pack()});if(dirty)pull();if(r.ok&&C.c===code){C.at=Date.now();C.n=n;keepC()}}
    let q=load(RKEY)||[];
    while(q.length){const r=await call({a:'report',c:C.c,...q[0]});if(!r.ok&&!r.drop)break;q=(load(RKEY)||[]).slice(1);store(RKEY,q)}
  }catch{}finally{busy=false}
}
function report(type,q,text){
  const key='neko-eigo-rday',d=load(key),n=d&&d.d===today()?d.n:0;if(n>=10)return false;store(key,{d:today(),n:n+1});
  const l=load(RKEY)||[];l.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),t:type,q,x:text.slice(0,300),w:S?'問題':tab==='log'?'きろく':tab,v:CONFIG.VER,u:`${/iPhone|iPad|Android/.exec(navigator.userAgent)?.[0]||'その他'} ${/OS (\d+_\d+)/.exec(navigator.userAgent)?.[1]?.replace('_','.')||''} ${screen.width}x${screen.height} ${standalone?'アイコン':'ブラウザ'} 記録${D.n}回 控え${C.n}回`,at:today()+' '+hm()});
  store(RKEY,l.slice(-20));sync();return true;
}

// ===== 音声（スマホ標準の読み上げ） =====
const TTS='speechSynthesis'in window&&'SpeechSynthesisUtterance'in window,WAIT=500;
let voice=null,sayT=0,unlocked=false,ac=null,warmT=-9e9,utt;
const pickVoice=()=>{const v=speechSynthesis.getVoices().filter(x=>/^en/i.test(x.lang));voice=v.find(x=>/samantha|google us/i.test(x.name))||v.find(x=>/en[-_]US/i.test(x.lang)&&x.localService)||v[0]||null};
if(TTS){pickVoice();speechSynthesis.addEventListener?.('voiceschanged',pickVoice)}
const talking=()=>speechSynthesis.speaking||speechSynthesis.pending;
const hush=()=>{clearTimeout(sayT);if(TTS&&talking())try{speechSynthesis.cancel()}catch{}};
function warm(){ // 出だしが欠けないよう、聞こえない音でスピーカーやイヤホンを先に起こす
  if(performance.now()-warmT<1500)return false;warmT=performance.now();
  try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return true;ac=ac||new A();if(ac.state!=='running')ac.resume();
    if(!warm.b){const n=ac.sampleRate*2;warm.b=ac.createBuffer(1,n,ac.sampleRate);const c=warm.b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()-.5)*.0004}
    const s=ac.createBufferSource();s.buffer=warm.b;s.connect(ac.destination);s.start()}catch{}
  return true;
}
function later(t){if(!TTS)return;hush();warm();
  if(!unlocked)try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u);unlocked=true}catch{} // iPhoneで、待ったあとも音を出せるようにする
  sayT=setTimeout(()=>speak(t),WAIT)}
function speak(t){if(!TTS)return;clearTimeout(sayT);unlocked=true;
  const b=talking();if(b)try{speechSynthesis.cancel()}catch{}
  const cold=warm(),go=()=>{try{utt=new SpeechSynthesisUtterance(t.replace(/—/g,'.'));utt.lang='en-US';if(voice)utt.voice=voice;utt.rate=D.set.slow?.75:1;speechSynthesis.speak(utt)}catch{}};
  if(cold||b)sayT=setTimeout(go,cold?250:120);else go()}

// ===== 絵 =====
const ICO='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z" fill="currentColor"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';
const PAW='<svg width="28" height="28" viewBox="0 0 24 24" fill="#2a2147" aria-hidden="true"><ellipse cx="12" cy="16" rx="5.500" ry="4.500"/><circle cx="5" cy="10.500" r="2.300"/><circle cx="9.500" cy="6.500" r="2.400"/><circle cx="14.500" cy="6.500" r="2.400"/><circle cx="19" cy="10.500" r="2.300"/></svg>';

// ねこ
const LV=[[0,'こねこ'],[3,'リボンねこ'],[8,'もふもふねこ'],[15,'おでかけねこ'],[30,'先生ねこ']];
const lv=()=>LV.reduce((r,l,i)=>D.n>=l[0]?i:r,0);
function cat(L,mood){
  const z=[.8,.86,1,1,1][L];
  const eyes=mood==='joy'?'<path d="M70 90q9-12 18 0M112 90q9-12 18 0" fill="none" stroke="#2a2147" stroke-width="5" stroke-linecap="round"/>'
   :'<g class="lids"><ellipse cx="79" cy="88" rx="8" ry="10" fill="#2a2147"/><ellipse cx="121" cy="88" rx="8" ry="10" fill="#2a2147"/><circle cx="82" cy="84" r="3" fill="#fff"/><circle cx="124" cy="84" r="3" fill="#fff"/></g>';
  return `<g transform="translate(${100-100*z} ${196-196*z}) scale(${z})">
  <path class="tail" d="M146 176c40 4 48-34 32-52" fill="none" stroke="#e98a35" stroke-width="16" stroke-linecap="round"/>
  <path d="M52 196c-6-46 14-76 48-76s54 30 48 76z" fill="#fff"/>
  <path d="M120 124c22 10 32 38 28 72h-22c6-26 4-50-6-72z" fill="#e98a35"/>
  <ellipse cx="78" cy="191" rx="17" ry="9" fill="#fff" stroke="#e4dfee" stroke-width="2.500"/><ellipse cx="122" cy="191" rx="17" ry="9" fill="#fff" stroke="#e4dfee" stroke-width="2.500"/>
  <path d="M48 66L44 18q20 4 36 24z" fill="#4a3f63"/><path d="M152 66l4-48q-20 4-36 24z" fill="#e98a35"/>
  <path d="M54 54l-2-24q10 4 18 14zM146 54l2-24q-10 4-18 14z" fill="#ffb7ac"/>
  <ellipse cx="100" cy="86" rx="61" ry="51" fill="#fff"/>
  <path d="M92 36c-28 1-50 18-53 44 12 4 26-2 34-14 8-10 14-18 19-30z" fill="#4a3f63"/>
  <path d="M108 36c28 1 50 18 53 44-12 4-26-2-34-14-8-10-14-18-19-30z" fill="#e98a35"/>
  ${eyes}
  <ellipse cx="62" cy="106" rx="9" ry="5.500" fill="#ffc6bd"/><ellipse cx="138" cy="106" rx="9" ry="5.500" fill="#ffc6bd"/>
  <path d="M94 100h12l-6 7z" fill="#e8452c"/>
  <path d="M86 111q7 8 14 0q7 8 14 0" fill="none" stroke="#2a2147" stroke-width="4" stroke-linecap="round"/>
  <path d="M46 98l-22-4M46 106l-22 4M154 98l22-4M154 106l22 4" stroke="#b9b1cc" stroke-width="3" stroke-linecap="round"/>
  ${L>=1?'<path d="M100 141l-24-11v24zM100 141l24-11v24z" fill="#e8452c"/><circle cx="100" cy="141" r="7" fill="#b52d18"/>':''}
  ${L===3?'<ellipse cx="100" cy="42" rx="62" ry="11" fill="#d9a441"/><path d="M66 40q2-34 34-34t34 34z" fill="#f0c265"/><path d="M66 40q1-9 3-14h62q2 5 3 14z" fill="#2450d8"/>':''}
  ${L===4?'<g fill="none" stroke="#2450d8" stroke-width="5"><circle cx="79" cy="88" r="17"/><circle cx="121" cy="88" r="17"/><path d="M96 86q4-4 8 0"/></g>':''}
  </g>`;
}
const catSvg=(m)=>`<svg class="mini" width="72" height="72" viewBox="0 0 200 200" aria-hidden="true">${cat(lv(),m)}</svg>`;
const scene=(m)=>`<svg class="scene" viewBox="0 0 360 250" preserveAspectRatio="xMidYMax meet" role="img" aria-label="本の上にすわる三毛ねこ">
 <circle cx="180" cy="128" r="120" fill="#ffe27a"/>
 <g transform="translate(80 5)">${cat(lv(),m)}</g>
 <rect x="62" y="200" width="236" height="26" rx="5" fill="#2450d8"/><rect x="70" y="206" width="228" height="14" fill="#fff"/><path d="M62 200h30v26H62z" fill="#2450d8"/>
 <rect x="44" y="226" width="262" height="26" rx="5" fill="#e8452c"/><text x="175" y="245" text-anchor="middle" font-size="16" font-weight="900" fill="#fff" font-family="inherit">HELLO CAT</text>
 <g font-weight="900" font-family="inherit" font-size="34"><text x="18" y="96" fill="#e8452c" transform="rotate(-12 18 96)">A</text><text x="312" y="80" fill="#2450d8" transform="rotate(10 312 80)">B</text><text x="306" y="176" fill="#fff" transform="rotate(-8 306 176)">C</text></g></svg>`;

// ===== 画面 =====
const snd=(t,l='音を聞く')=>TTS?`<button class="snd" data-say="${t}">${ICO}${l}</button>`:'';
const kana=w=>D.set.kana?`<div class="kana">${w.kana}</div>`:'';
const inFrame=(()=>{try{return window.top!==window}catch{return true}})();
const standalone=!!navigator.standalone||matchMedia('(display-mode: standalone)').matches;
function tip(){ // 記録が消えにくいよう、ホーム画面から使ってもらう
  if(inFrame||!/iPhone|iPad/.test(navigator.userAgent)||standalone)return'';
  return`<div class="tip"><div class="in">${/Line\//i.test(navigator.userAgent)?'<b>LINEの中で開いています</b>メニューから「Safariで開く」（ブラウザで開く）を選んでください。':'<b>先にホーム画面へ追加してください</b>共有ボタン →「ホーム画面に追加」。できたアイコンから始めてください。ここ（ブラウザ）でつけた記録は、アイコンのほうには自動で移りません。'+(D.n?'移すときは、設定の「引き継ぎコード」を使います。':'')}</div></div>`;
}
function home(){
  const d=due(),L=D.set.lv,nx=nextLes(),h=new Date().getHours(),se=load(SKEY),ok=se&&valid(se);
  const hi=h<5?'こんばんは。':h<11?'おはよう！':h<18?'こんにちは！':'こんばんは。';
  const msg=ok?'さっきのつづきから、できるよ。':d.length?`${NM[L]}の復習が${d.length}問あるよ。いっしょに思い出そう。`:D.days[today()]?'今日のスタンプはもうもらったよ。えらい！':D.n?'今日も1回だけ、やってみよう。':'まずは1回、3分くらいだよ。';
  const wk=week(),nw=wk.filter(x=>D.days[x]).length,gl=D.set.goal;
  app.innerHTML=`${tip()}<div class="hero"><div class="in"><h1>ねこと英語</h1><p class="say">${hi}${msg}</p>${scene(D.days[today()]?'joy':'')}</div></div>
  <div class="in">${keep?'':'<p class="note" style="margin-top:12px">この画面では記録を保存できません。プライベートブラウズを使っている場合は、ふつうの画面で開いてください。</p>'}
  <div class="lv"><p>今日はどのレベルにする？</p><div class="seg">${NM.map((x,i)=>{const n=due(i).length;return`<button data-lv="${i}" aria-pressed="${i===L}">${x}<small>${n?`復習${n}問`:['やさしい','ふつう','チャレンジ'][i]}</small></button>`}).join('')}</div></div>
  <div class="go"><button class="main" data-a="today">今日の1回をはじめる<small>${ok?'さっきのつづきから':d.length?`復習 ${Math.min(d.length,10)}問`:nx?nx.n:'ランダム10問'}</small></button>
  <button class="second" data-a="mix">${NM[L]}のランダム10問</button><button class="second" data-a="mixall">中1〜中3ミックス10問</button><button class="second" data-tab="pick">${NM[L]}のレッスンをえらぶ</button></div>
  <section><h2>今週の目標</h2><p>${nw>=gl?`週${gl}日、達成！`:`${nw}日できた。あと${gl-nw}日で達成。`}</p><div class="wk">${wk.map((x,i)=>`<span class="${D.days[x]?'on':''} ${x===today()?'today':''}"><small>${'月火水木金土日'[i]}</small><i>${D.days[x]?PAW:''}</i></span>`).join('')}</div></section></div>`;
}
function pick(){
  const L=D.set.lv,nx=nextLes();
  app.innerHTML=`<div class="in"><button class="second back" data-tab="home">ホームへもどる</button><section><h2>${NM[L]}のテーマ</h2><div class="th">${THEMES.filter(t=>t.lv===L).map(t=>{const n=t.les.filter(l=>D.done[l.id]).length;return`<button data-th="${t.id}" class="${n===t.les.length?'all':nx&&nx.T===t?'next':''}"><i aria-hidden="true">${t.pic}</i><b>${t.n}${t.les.some(l=>l.g)?'・文法':''}</b><span>${n===t.les.length?'できた':`${n}／${t.les.length}`}</span></button>`}).join('')}</div></section></div>`;
}
function theme(){
  const t=THEMES.find(x=>x.id===th),nx=nextLes();if(!t)return pick();
  app.innerHTML=`<div class="in"><button class="second back" data-tab="pick">テーマ一覧へもどる</button><section><h2>${NM[t.lv]}　${t.n}</h2><div class="ls">${t.les.map(l=>`<button data-les="${l.id}" class="${D.done[l.id]?'done':l===nx?'next':''}"><span class="pic" aria-hidden="true">${l.pic}</span><span><b>${l.n}</b><span class="note">${l.sub}</span></span><span class="st">${D.done[l.id]?'できた':l===nx?'つぎ':''}</span></button>`).join('')}</div></section></div>`;
}
const prevOf=(k,i)=>{for(let j=i-1;j>=0;j--)if(D.hist[j].k===k)return D.hist[j]};
const diff=(h,p)=>!p||p.all!==h.all?'':h.ok>p.ok?`前回より +${h.ok-p.ok}`:h.ok===p.ok?'前回と同じ':'';
let more=false,wmore=false,rt=-1;
function histHtml(){
  if(!D.hist.length)return'<p class="note">レッスンが終わると、日付と点数がここに残ります。</p>';
  const N=D.hist.length,v=[];for(let i=N-1;i>=0&&v.length<(more?100:5);i--)v.push({h:D.hist[i],p:prevOf(D.hist[i].k,i)});
  return`<div class="hs">${v.map(({h,p})=>{const n=kname(h.k),df=diff(h,p);return`<div><div class="hl"><span class="note">${md(h.d)} ${h.t}</span><b>${n[0]}　${n[1]}</b>${df?`<span class="up">${df}</span>`:''}</div><div class="pt"><b>${h.ok}</b>／${h.all}</div><div class="br"><i style="width:${h.all?h.ok/h.all*100:0}%"></i></div></div>`}).join('')}</div>${N>5?`<button class="second ${more?'stick':''}" style="margin-top:12px" data-a="more">${more?'点数の記録をとじる':`もっと見る（${N>100?'最近100回':`全${N}回`}）`}</button>`:''}`;
}
function wordHtml(){
  const a=Object.keys(D.items).filter(k=>W[k]).reverse(),v=wmore?a:a.slice(0,5);
  if(!a.length)return'<p class="note">単語のレッスンをすると、ここにたまっていきます。</p>';
  return`<p class="note">新しい順です。さわると音が出ます。</p><div class="book">${v.map(k=>{const w=W[k];return`<button data-say="${w.en}"><i aria-hidden="true">${w.pic||'・'}</i><span><b>${w.en}</b><span class="note">${w.ja}${D.set.kana?'　'+w.kana:''}</span></span>${TTS?ICO:''}</button>`}).join('')}</div>${a.length>5?`<button class="second ${wmore?'stick':''}" style="margin-top:12px" data-a="wmore">${wmore?'単語帳をとじる':`もっと見る（全${a.length}語）`}</button>`:''}`;
}
const RT=['問題のまちがい','表示がおかしい','音が出ない','記録がおかしい','要望・その他'];
const repForm=()=>`<p class="note">困っていることをえらんで送ってください。ひとことは書かなくても大丈夫です。</p><div class="rt">${RT.map((x,i)=>`<button data-rt="${i}" aria-pressed="false">${x}</button>`).join('')}</div><textarea id="rx" maxlength="300" aria-label="ひとこと（なくてもOK）" placeholder="ひとこと（なくてもOK）"></textarea><button class="main" id="rs2" data-a="send" disabled>送る</button>`;
function log(){
  rt=-1;const n=new Date(),y=n.getFullYear(),m=n.getMonth(),f=new Date(y,m,1).getDay(),c=new Date(y,m+1,0).getDate(),L=lv(),nl=LV[L+1];
  app.innerHTML=`<div class="hero"><div class="in"><h1>${LV[L][1]}</h1><p class="say">${nl?`あと${nl[0]-D.n}回で「${nl[1]}」になるよ。`:'りっぱな先生ねこになりました！'}</p>${scene('joy')}<div class="nums"><div><b>${Object.keys(D.days).length}</b>スタンプ</div><div><b>${Object.keys(D.items).filter(k=>W[k]).length}</b>出会った単語</div><div><b>${Object.values(D.items).filter(x=>x.s===3).length}</b>身についた</div></div><p class="nn">「身についた」は、1週間後の復習でも正解した単語と文法の数です。</p></div></div>
  <div class="in"><section><h2>${m+1}月のスタンプ</h2><p class="note">休んでも、へりません。</p><div class="cal">${'日月火水木金土'.split('').map(x=>`<span>${x}</span>`).join('')}${'<span></span>'.repeat(f)}${Array.from({length:c},(_,i)=>{const k=ymd(new Date(y,m,i+1));return`<span class="${D.days[k]?'on':''} ${k===today()?'today':''}">${D.days[k]?PAW:i+1}</span>`}).join('')}</div></section>
  <section><h2>点数の記録</h2><div id="hi">${histHtml()}</div></section>
  <section><h2>単語帳</h2><div id="wb">${wordHtml()}</div></section>
  <section><h2>不具合・要望を送る</h2><div id="rp">${repForm()}</div></section></div>`;
}
const SEG=(k,o)=>`<div class="seg">${o.map(x=>`<button data-set="${k}" data-v="${x[1]}" aria-pressed="${D.set[k]===x[1]}">${x[0]}</button>`).join('')}</div>`;
function sett(){
  const a=C.at?new Date(C.at):null;
  app.innerHTML=`<div class="in"><section><h2>週の目標</h2>${SEG('goal',[1,2,3,4,5,6,7].map(x=>[x,x]))}<p class="note" style="margin-top:8px">1週間に何日やるか。いつでも変えられます。</p></section>
  <section><h2>文字の大きさ</h2>${SEG('size',[['ふつう',0],['大きい',1],['特大',2]])}</section>
  <section><h2>カタカナの読み</h2>${SEG('kana',[['出す',1],['出さない',0]])}</section>
  <section><h2>音の速さ</h2>${SEG('slow',[['ゆっくり',1],['ふつう',0]])}<div>${snd('Hello! I like cats.','ためしに聞く')}</div><p class="note" style="margin-top:8px">${TTS?'聞こえないときは、音量とマナーモードを確認してください。':'このブラウザでは音声を使えません。'}</p></section>
  <section><h2>記録の引き継ぎ</h2><p class="note">${ONLINE?'記録はこのスマホに保存され、控えも自動で残ります。機種変更をしたときや、記録が消えたときは、引き継ぎコードで元にもどせます。先に一度コピーして、LINEのメモなどに残しておいてください。':'記録はこのスマホに保存されます。機種変更の前に、引き継ぎコードをコピーして、LINEのメモなどに残してください。'}</p>
  <div class="gap">${ONLINE?`<div class="ex" style="margin:0"><span class="note">引き継ぎコード</span><br><b>${C.c}</b><br><span class="note">${a?`最後の控え：${md(ymd(a))} ${String(a.getHours()).padStart(2,'0')}:${String(a.getMinutes()).padStart(2,'0')}`:'控えは、次に1回終わったときに残ります。'}</span></div>`:''}<button class="second" id="cp" data-a="copy" aria-live="polite">引き継ぎコードをコピー</button>
  <input type="text" id="code" aria-label="引き継ぎコード" placeholder="もどすときは、ここにコードをはる" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="second" id="rst" data-a="restore">このコードで記録をもどす</button><p id="msg" role="status" style="font-weight:700"></p></div></section>
  <section><h2>はじめからやり直す</h2><div class="gap" id="rs"><button class="second" data-a="ask-reset">記録を消す</button></div></section>
  <p class="note" style="margin-top:26px">ねこと英語 ${CONFIG.VER}<br>記録：${D.n}回分　最後の保存：${savedAt?md(ymd(new Date(savedAt)))+' '+hm(new Date(savedAt)):'まだ'}<br>開き方：${inFrame?'Claude':standalone?'ホーム画面のアイコン':'ブラウザ'}</p></div>`;
}
const VIEW={home,log,set:sett,pick,theme};
function draw(top=true){
  hush();S=null;document.querySelector('.fb')?.remove();document.querySelector('.qt')?.remove();nav.hidden=false;app.className='';more=wmore=false;VIEW[tab]();
  const t=tab==='pick'||tab==='theme'?'home':tab;for(const b of nav.querySelectorAll('button'))b.dataset.tab===t?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
  if(top)scrollTo(0,0);
}

// ===== レッスン =====
const FORMS=id=>[0,1,...(TTS?[2]:[]),...(W[id].gap?[3]:[])],FN=['pic','en','ear','gap'];
const others=w=>shuf(w.T.w.filter(x=>x!==w.id)).slice(0,3);
const mkw=(id,f)=>({k:FN[f],id,o:shuf([id,...others(W[id])])});
const mkg=id=>({k:'g',id,o:shuf(G[id].o||G[id].a.split(' ').slice(0,-1))});
function mk(id){ // 同じ単語でも、前と違う聞き方にする
  if(!W[id])return mkg(id);
  const p=D.items[id]?.k,f=FORMS(id).filter(x=>x!==p);return mkw(id,shuf(f)[0]);
}
const fresh=(ids,n)=>shuf(ids).sort((a,b)=>(D.seen[a]||0)-(D.seen[b]||0)).slice(0,n); // まだ出ていない→出たのが古い順
const valid=s=>{try{return Array.isArray(s.q)&&s.i<=s.q.length&&KEYS.has(s.key)&&Array.isArray(s.bad)&&s.q.every(q=>q.k==='p'?lesOf[q.id].g.p[q.n]:q.k==='intro'?W[q.id]:q.k==='g'?G[q.id]:W[q.id]&&FN.includes(q.k)&&q.o.every(x=>W[x]))}catch{return false}};
function start(l){
  let q;
  if(l.g)q=[...l.g.p.map((_,n)=>({k:'p',id:l.id,n})),...fresh(l.g.q.map((_,k)=>l.id+'-'+k),5).map(mkg)];
  else{const f=Object.fromEntries(l.w.map(id=>[id,shuf(FORMS(id))]));q=[...l.w.map(id=>({k:'intro',id})),...shuf(l.w).map(id=>mkw(id,f[id][0])),...shuf(l.w).map(id=>mkw(id,f[id][1]))]}
  run({les:l.id,key:l.id,q,i:0,bad:[]});
}
function run(s){S=s;nav.hidden=true;app.className='les';ses(S);step()}
const pics=q=>`<div class="opts two">${q.o.map(x=>`<button data-o="${x}">${q.o.every(y=>W[y].pic)?`<em aria-hidden="true">${W[x].pic}</em>`:''}${W[x].ja}</button>`).join('')}</div>`;
const ens=q=>`<div class="opts">${q.o.map(x=>`<button data-o="${x}">${W[x]?W[x].en:x}</button>`).join('')}</div>`;
const BL='<span aria-label="空欄">＿＿</span>',big=(t,n)=>`<div class="en${t.length>n?' s':''}">${t.replace('___',BL)}</div>`;
function step(){
  hush();document.querySelector('.fb')?.remove();
  if(S.i>=S.q.length)return finish();
  const q=S.q[S.i],w=W[q.id],g=G[q.id];let h='';
  if(q.k==='intro')h=`<p class="ask">新しいことば</p><div class="card">${w.pic?`<div class="big" aria-hidden="true">${w.pic}</div>`:''}${big(w.en,9)}${kana(w)}<div style="font-weight:700">${w.ja}</div>${snd(w.en)}</div><div class="ex"><b>${w.ex}</b><br>${w.exj}<br>${snd(w.ex,'文を聞く')}</div><div class="foot"><button class="main bot" data-a="next">つぎへ</button></div>`;
  else if(q.k==='p'){const P=lesOf[q.id].g.p,p=P[q.n];h=`<div class="point"><h2>${p[0]}</h2><p>${p[1]}</p></div><div class="card">${big(p[2],16)}<div style="font-weight:700">${p[3]}</div>${snd(p[2])}</div>${D.done[q.id]&&q.n<P.length-1?'<button class="link" data-a="skip">説明をとばしてクイズへ</button>':''}<div class="foot"><button class="main bot" data-a="next">${q.n<P.length-1?'つぎへ':'クイズへ'}</button></div>`}
  else if(q.k==='pic')h=`<p class="ask">英語でどれ？</p><div class="card">${w.pic?`<div class="big" aria-hidden="true">${w.pic}</div><div style="font-weight:700">${w.ja}</div>`:`<div class="nopic">${w.ja}</div>`}</div>${ens(q)}`;
  else if(q.k==='en')h=`<p class="ask">どの意味？</p><div class="card">${big(w.en,9)}${snd(w.en)}</div>${pics(q)}`;
  else if(q.k==='ear')h=`<p class="ask">聞こえたのはどれ？</p><div class="card">${snd(w.en,'もう一度聞く')}<div id="eye"><button class="link" data-a="eye">文字で見る</button></div></div>${pics(q)}`;
  else if(q.k==='gap')h=`<p class="ask">あてはまるのはどれ？</p><div class="card">${big(w.gap,1)}<div style="font-weight:700">${w.exj}</div></div>${ens(q)}`;
  else if(g.o)h=`<p class="ask">あてはまるのはどれ？</p><div class="card">${big(g.s,1)}<div style="font-weight:700">${g.ja}</div></div>${ens(q)}`;
  else{S.put=[];h=`<p class="ask">ことばを順番にさわって、文を作ろう</p><div class="card"><div style="font-weight:900;font-size:1.2rem">${g.ja}</div></div><div class="put" id="put"></div><div class="tiles">${q.o.map((x,i)=>`<button data-t="${i}">${x}</button>`).join('')}</div><div class="foot"><button class="main bot" id="chk" data-a="check" disabled>これでOK</button></div>`}
  app.innerHTML=`<div class="in"><div class="top"><button data-a="quit">やめる</button><div class="bar" role="progressbar" aria-label="進みぐあい" aria-valuemin="0" aria-valuemax="${S.q.length}" aria-valuenow="${S.i}"><i style="width:${S.i/S.q.length*100}%"></i></div></div>${h}</div>`;
  if(S.put)puts();
  scrollTo(0,0);
  if(q.k==='intro'||q.k==='ear')later(w.en);
}
function puts(){
  const q=S.q[S.i],end=G[q.id].a.split(' ').pop();
  $('#put').innerHTML=S.put.length?S.put.map(i=>`<button data-u="${i}">${q.o[i]}</button>`).join('')+`<b style="font-size:1.4rem">${end}</b>`:'<span class="note">ここに文ができます</span>';
  for(const b of app.querySelectorAll('[data-t]'))b.classList.toggle('used',S.put.includes(+b.dataset.t));
  $('#chk').disabled=S.put.length<q.o.length;
}
const full=id=>W[id]?W[id].en:G[id].o?G[id].s.replace('___',G[id].a):G[id].a.replace(/ ([.?])$/,'$1');
function answer(ok){
  const q=S.q[S.i],w=W[q.id],g=G[q.id];
  D.seen[q.id]=++cnt;
  if(!ok){if(!S.bad.includes(q.id))S.bad.push(q.id);D.items[q.id]={s:0,d:today(1)};S.q.push({...q,o:shuf(q.o)})}
  save();S.kinds=S.kinds||{};if(w)S.kinds[q.id]=FN.indexOf(q.k);ses({...S,i:S.i+1,put:undefined});
  const f=document.createElement('div');f.className='fb '+(ok?'ok':'ng');f.setAttribute('role','status');
  f.innerHTML=`<div class="in"><div class="row">${catSvg(ok?'joy':'')}<div><h3>${ok?shuf(['せいかい！','ばっちり！','その調子！'])[0]:'おしい！ 答えはこれ'}</h3><div class="en">${full(q.id)}${w?`<span style="font-size:1rem">　${w.ja}</span>`:''}</div>${w?`<div>${w.ex}<br><span class="note">${w.exj}</span></div>`:`<div>${g.y}</div>`}${ok?'':'<div class="note">あとでもう一度出るよ。</div>'}</div></div><button class="link" data-a="odd">この問題、変かも</button><button class="main" data-a="next">つぎへ</button></div>`;
  for(const b of app.querySelectorAll('[data-o],[data-t],[data-u],#chk'))b.disabled=true;
  document.body.append(f);app.firstElementChild.style.paddingBottom=f.offsetHeight+16+'px';
  f.querySelector('.main').focus({preventScroll:true});later(q.k==='gap'?w.ex:full(q.id));
}
function finish(){
  const ids=[...new Set(S.q.filter(q=>q.k!=='intro'&&q.k!=='p').map(q=>q.id))];
  for(const id of ids){
    if(!S.bad.includes(id)){const it=D.items[id];
      if(!it)D.items[id]={s:2,d:today(7)};              // 一度で正解 → 1週間後に確認
      else if(it.s<3&&it.d<=today()){it.s++;it.d=it.s<3?today([1,3,7][it.s]):today()}} // 翌日→3日後→1週間後→身についた
    if(S.kinds?.[id]>=0)D.items[id].k=S.kinds[id]}
  const b=lv(),first=!D.days[today()];D.n++;D.days[today()]=(D.days[today()]||0)+1;if(S.les)D.done[S.les]=(D.done[S.les]||0)+1;
  const H={d:today(),t:hm(),k:S.key,ok:ids.length-S.bad.length,all:ids.length};D.hist.push(H);if(D.hist.length>500)D.hist.shift();
  const pv=prevOf(H.k,D.hist.length-1),df=diff(H,pv),n=kname(H.k),wd=week().filter(x=>D.days[x]).length,up=lv()>b,bad=S.bad;
  save();ses(null);S=null;app.className='les';
  app.innerHTML=`<div class="hero"><div class="in" style="min-height:0;padding-bottom:0"><h1>おつかれさま！</h1><p class="say">${up?`「${LV[lv()][1]}」になったよ！`:first?'今日のスタンプをもらったよ。':'もう1回できたね。すごい！'}</p>${scene('joy')}</div></div><div class="in" style="min-height:0"><section><h2>${n[0]}　${n[1]}</h2><div class="sc"><b>${H.ok}</b>／${H.all}問 正解</div>${pv&&pv.all===H.all?`<p class="cmp"><span>前回 ${pv.ok}</span><span aria-hidden="true">→</span><span class="now">今回 ${H.ok}</span>${df?`<b>${df}</b>`:''}</p>`:'<p class="note">次からは、前回の点数とくらべられます。</p>'}<p style="margin-bottom:10px">今週 ${wd}日目${wd>=D.set.goal?'。週の目標を達成！':`（目標は週${D.set.goal}日）`}</p>${bad.length?`<p>この${bad.length}問は、明日また復習に出ます。</p><div class="ex" style="margin-top:10px">${bad.map(id=>W[id]?`${W[id].en}（${W[id].ja}）`:full(id)).join('<br>')}</div>`:'<p style="margin-bottom:16px">ぜんぶ一度で正解でした。</p>'}</section><div class="foot"><button class="main bot" data-tab="home">ホームへもどる</button></div></div>`;
  scrollTo(0,0);sync();
}

// ===== 操作 =====
const msg=t=>{const m=$('#msg');if(m)m.textContent=t};
let sure='';
const act={
  next(){S.i++;delete S.put;ses(S);step()},
  skip(){while(S.q[S.i].k==='p')S.i++;ses(S);step()},
  quit(){
    if(!S||!S.i)return act['quit-yes']();
    hush();const q=document.createElement('div');q.className='qt';q.setAttribute('role','dialog');q.setAttribute('aria-label','やめる確認');
    q.innerHTML='<div><h3>ここでやめる？</h3><p>この回は、まだ点数に残りません。</p><p class="note">つづきは、ホームの「今日の1回」から始められます。</p><button class="main" data-a="quit-no">つづける</button><button class="second" data-a="quit-yes">やめる</button></div>';
    document.body.append(q);q.querySelector('.main').focus({preventScroll:true});
  },
  'quit-no'(){document.querySelector('.qt')?.remove()},
  'quit-yes'(){tab='home';draw()},
  today(){const s=load(SKEY),nx=nextLes();if(s&&valid(s))run(s);else if(due().length)run({les:null,key:'rv'+D.set.lv,q:due().slice(0,10).map(mk),i:0,bad:[]});else if(nx)start(nx);else act.mix()},
  mix(){run({les:null,key:'rn'+D.set.lv,q:shuf(fresh(ALL.filter(k=>lvOf(k)===D.set.lv),10)).map(mk),i:0,bad:[]})},
  mixall(){run({les:null,key:'rnm',q:shuf(fresh(ALL,10)).map(mk),i:0,bad:[]})},
  eye(){$('#eye').innerHTML=`<div class="en">${W[S.q[S.i].id].en}</div>`},
  check(){const q=S.q[S.i],t=S.put.map(i=>q.o[i]).join(' '),g=G[q.id];answer([g.a,...(g.b||[])].some(x=>x.split(' ').slice(0,-1).join(' ')===t))},
  odd(b){const q=S.q[S.i],ok=report(0,q.id+'/'+q.k,'');b.disabled=true;b.textContent=ok?'報告しました。ありがとう！':'今日はもうたくさん送っています'},
  more(){more=!more;$('#hi').innerHTML=histHtml();if(!more)$('#hi').parentNode.scrollIntoView()},
  wmore(){wmore=!wmore;$('#wb').innerHTML=wordHtml();if(!wmore)$('#wb').parentNode.scrollIntoView()},
  send(){const ok=report(rt,'',$('#rx').value);$('#rp').innerHTML=`<div class="ex">${ok?`<b>ありがとうございます！</b><br>「${RT[rt]}」を受け付けました。${ONLINE&&navigator.onLine!==false?'':'<br><span class="note">つながったときに、自動で送ります。</span>'}`:'<b>今日はもう10件送っています</b><br>続きは明日送ってください。'}</div><button class="second" data-a="again">ほかにも送る</button>`},
  again(){rt=-1;$('#rp').innerHTML=repForm()},
  async copy(){
    const c=ONLINE?C.c:btoa(pack()),b=$('#cp'),t=document.createElement('textarea');let ok=false;
    if(ONLINE)sync();
    t.value=c;t.readOnly=true;t.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;min-height:0;padding:0;border:0;opacity:0';
    document.body.append(t);t.focus({preventScroll:true});t.setSelectionRange(0,c.length);try{ok=document.execCommand('copy')}catch{}t.remove();
    if(!ok)try{await navigator.clipboard.writeText(c);ok=true}catch{}
    if(!b.isConnected)return;
    if(ok){b.textContent='コピーしました！';b.classList.add('did');clearTimeout(act.tm);act.tm=setTimeout(()=>{b.textContent='引き継ぎコードをコピー';b.classList.remove('did')},4000)}
    else{const x=$('#code');x.value=c;x.focus();x.select();msg('自動でコピーできませんでした。上のコードを長押しして「すべてを選択」→「コピー」をおしてください。')}
  },
  async restore(b){
    const v=$('#code').value.trim(),up=v.toUpperCase().replace(/[\s‐－ー―]/g,'-');let o=null,code=null;
    if(CODE.test(up)){
      if(!ONLINE)return msg('このコードは、まだ使えません。');
      b.disabled=true;msg('控えをさがしています…');
      try{const r=await call({a:'load',c:up});if(r.ok&&r.d){o=unpack(r.d);code=up}else{b.disabled=false;return msg('このコードの控えが見つかりませんでした。文字をもう一度確認してください。')}}catch{b.disabled=false;return msg('つながりませんでした。電波のよいところで、もう一度おしてください。')}
      b.disabled=false;if(!b.isConnected)return;
    }else{try{o=unpack(atob(v))}catch{}}
    if(!o||typeof o!=='object'||!o.items||!Number.isInteger(o.n))return msg('コードを読み取れませんでした。最初から最後まで、はってあるか確認してください。');
    if(D.n&&sure!==v){sure=v;return msg(`今の記録（${D.n}回分）は、コードの記録（${o.n}回分）に置きかわります。よければもう一度おしてください。`)}
    sure='';D=clean(o);cnt=Math.max(0,...Object.values(D.seen));save();ses(null);
    C=code?{c:code,at:Date.now(),n:D.n}:{c:newCode(),at:0,n:0};keepC();look();sett();msg('記録をもどしました。');$('#msg').scrollIntoView({block:'center'});sync();
  },
  'ask-reset'(){$('#rs').innerHTML='<p style="font-weight:700">スタンプもねこの成長も、すべて消えます。</p><button class="main" data-a="cancel">やっぱりやめる</button><button class="second" data-a="reset" style="color:#b52d18">すべて消す</button>'},
  cancel(){$('#rs').innerHTML='<button class="second" data-a="ask-reset">記録を消す</button>'},
  reset(){D=clean({set:D.set});cnt=0;save();ses(null);C={c:newCode(),at:0,n:0};keepC();tab='home';draw()}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(dirty)pull();
  if(d.say)speak(d.say);
  else if(d.o){const q=S.q[S.i],a=G[q.id]?G[q.id].a:q.id,ok=d.o===a;b.classList.add(ok?'good':'bad');if(!ok)for(const x of app.querySelectorAll('[data-o]'))if(x.dataset.o===a)x.classList.add('good');answer(ok)}
  else if(d.t){if(!S.put.includes(+d.t)){S.put.push(+d.t);puts()}}
  else if(d.u){S.put=S.put.filter(x=>x!==+d.u);puts()}
  else if(d.tab){tab=d.tab;draw()}
  else if(d.th){th=d.th;tab='theme';draw()}
  else if(d.les)start(lesOf[d.les]);
  else if(d.lv){D.set.lv=+d.lv;save();draw(false)}
  else if(d.rt){rt=+d.rt;for(const x of app.querySelectorAll('[data-rt]'))x.setAttribute('aria-pressed',x===b);$('#rs2').disabled=false}
  else if(d.set){D.set[d.set]=+d.v;save();look();const y=scrollY;sett();scrollTo(0,y)}
  else if(d.a)act[d.a](b);
});
document.addEventListener('touchstart',()=>{},{passive:true}); // iPhoneで、押した反応をすぐ出す
let day=today();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;fresher();if(day!==today()){day=today();if(!S&&app.className==='')draw()}sync()});
addEventListener('online',sync);
addEventListener('storage',e=>{if(e.key!==KEY&&e.key!==null)return;dirty=true;if(document.visibilityState==='visible')fresher()});
addEventListener('pageshow',e=>{if(e.persisted)fresher()});
async function boot(){
  const w=await Promise.race([idbGet(),new Promise(ok=>setTimeout(()=>ok(null),load(KEY)?400:1500))]);
  pull();const v=load(KEY);
  if(w&&w.d&&(w.d.at||0)>(v?.at||0)){D=clean(w.d);savedAt=w.d.at;cnt=Math.max(0,...Object.values(D.seen));if(okC(w.c))C=w.c;store(SKEY,w.s||null)}
  if(!okC(C))C=okC(w?.c)?w.c:{c:newCode(),at:0,n:0};
  store(CKEY,C);look();save();draw();setTimeout(sync,1500);
}
addEventListener('pagehide',()=>{if(okC(C)&&!((load(KEY)?.at||0)>savedAt))snap()});
boot();
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator&&!inFrame&&location.protocol.startsWith('http'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
if(location.hostname==='localhost')window.T={W,G,LES,THEMES,ALL,clean,pack:()=>pack(),unpack,D:()=>D};
})();
