// 2回目からは通信を待たずに開く。中身を変えたら V を変える（build.py が自動で変える）
const V='neko-eigo-5b45e41f8e';
const FILES=['./','index.html','style.css','config.js','app.js','data/j1.js','data/j2.js','data/j3.js','fonts/zmg-500.woff2','fonts/zmg-700.woff2','fonts/zmg-900.woff2','fonts/lat-500.woff2','fonts/lat-700.woff2','fonts/lat-900.woff2','icons/icon-180.png','manifest.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('neko-eigo-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
