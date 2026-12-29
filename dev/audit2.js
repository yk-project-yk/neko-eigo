()=>{const base=(()=>{ // 文字どうし・文字と絵の重なり、はみ出し、サイズ未指定の絵を探す
 const out=[],vw=innerWidth,roots=[document.querySelector('.fb')||document.querySelector('#app')];
 if(document.querySelector('.fb'))roots.push(document.querySelector('#app'));
 for(const root of roots){const T=[];const tw=document.createTreeWalker(root,4);let n;
  while(n=tw.nextNode()){if(!n.data.trim()||n.parentElement.closest('svg,style,.used,.stick,.foot'))continue;const r=document.createRange();r.selectNodeContents(n);const pic=n.parentElement.matches('.big,em,i');for(const q of (pic?[n.parentElement.getBoundingClientRect()]:r.getClientRects()))if(q.width>1)T.push({n,q,t:n.data.trim().slice(0,14)})}
  const pad=3,hit=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>pad&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>pad+3;
  T.forEach((a,i)=>{if(a.q.left<-1||a.q.right>vw+1)out.push('はみ出し '+a.t);
   const box=a.n.parentElement.closest('button,.card,.ex,.say');if(box){const b=box.getBoundingClientRect();if(a.q.left<b.left-1||a.q.right>b.right+1||a.q.top<b.top-4||a.q.bottom>b.bottom+4)out.push('枠の外 '+a.t)}
   for(let j=i+1;j<T.length;j++)if(hit(a.q,T[j].q))out.push('文字重なり '+a.t+' × '+T[j].t)});
  root.querySelectorAll('svg').forEach(s=>{const b=s.getBoundingClientRect(),c=s.classList.contains('scene');
   if(!c&&!(s.hasAttribute('width')&&s.hasAttribute('height')))out.push('絵のサイズ未指定');
   if(!c&&b.width>80)out.push('絵が大きすぎ '+b.width);
   T.forEach(a=>{if(hit(a.q,b))out.push('絵と文字 '+a.t)})})}
 return [...new Set(out)]})();const out=[...base],H=innerHeight,vis=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'};
 const scope=document.querySelector('.fb')||document,B=[...scope.querySelectorAll('button')].filter(vis);
 for(const b of B){const r=b.getBoundingClientRect();if(r.height<44||r.width<(b.closest('.seg')?36:44))out.push(`小さいボタン ${b.textContent.trim().slice(0,12)} ${Math.round(r.width)}x${Math.round(r.height)}`)}
 for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i].getBoundingClientRect(),b=B[j].getBoundingClientRect();if(B[i].closest('nav,.stick,.bot')||B[j].closest('nav,.stick,.bot'))continue;if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)out.push('ボタン重なり '+B[i].textContent.slice(0,8)+'×'+B[j].textContent.slice(0,8))}
 if(document.documentElement.scrollWidth>innerWidth)out.push('横スクロール');
 return [...new Set(out)]}
