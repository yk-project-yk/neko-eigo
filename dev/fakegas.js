// GASの代わり: Code.gs をそのまま動かして確認する
const http=require('http'),fs=require('fs'),vm=require('vm'),path=require('path');
const sheets={},props={},mails=[];
const mkS=n=>{const g=[];const get=(r,c)=>g[r-1]?.[c-1]??'';const o={g,getLastRow:()=>g.reduce((m,r,i)=>r&&r.some(x=>x!=='')?i+1:m,0),getLastColumn:()=>Math.max(0,...g.map(r=>r?r.reduce((m,x,i)=>x!==''?i+1:m,0):0)),setFrozenRows(){},
 getRange:(r,c,nr=1,nc=1)=>{const R={getValue:()=>get(r,c),getValues:()=>Array.from({length:nr},(_,i)=>Array.from({length:nc},(_,j)=>get(r+i,c+j))),setValues(v){if(v.length!==nr||v[0].length!==nc)throw Error('範囲');v.forEach((x,i)=>x.forEach((y,j)=>{if(String(y).length>50000)throw Error('セル上限');(g[r-1+i]??=[])[c-1+j]=y;for(let k=0;k<g[r-1+i].length;k++)g[r-1+i][k]??=''}));return R},clearContent(){R.setValues(Array.from({length:nr},()=>Array(nc).fill('')));return R},setNumberFormat:()=>R,setFontWeight:()=>R,setBackground:()=>R};return R}};return o};
const ctx={SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:n=>sheets[n],insertSheet:n=>sheets[n]=mkS(n),getUrl:()=>'sheet-url'})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>props[k]=v})},Utilities:{formatDate:(d,z,f)=>f==='yyyyMMdd'?d.toISOString().slice(0,10).replace(/-/g,''):d.toISOString()},MailApp:{getRemainingDailyQuota:()=>9,sendEmail:(...a)=>mails.push(a)},Session:{getEffectiveUser:()=>({getEmail:()=>'me'})},ContentService:{createTextOutput:t=>({t,setMimeType(){return this}}),MimeType:{JSON:1}},Logger:{log(){}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/gas/Code.gs','utf8'),ctx);ctx.setup();
let up=true;const MT={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',woff2:'font/woff2',png:'image/png'};
http.createServer((q,r)=>{const u=q.url.split('?')[0];
 if(u==='/_state')return r.end(JSON.stringify({s:Object.fromEntries(Object.entries(sheets).map(([k,v])=>[k,v.g])),mails,props}));
 if(u==='/_up'){up=q.url.endsWith('1');return r.end()}
 if(u==='/_clear'){for(const k in props)delete props[k];return r.end()}
 if(u==='/exec'){let b='';q.on('data',d=>b+=d).on('end',()=>{if(!up)return r.destroy();r.setHeader('Content-Type','application/json');r.end(ctx.doPost({postData:{contents:b}}).t)});return}
 let f=path.join(__dirname,'app',u==='/'?'index.html':u);if(!fs.existsSync(f)){r.statusCode=404;return r.end()}
 let c=fs.readFileSync(f);if(u==='/config.js')c=String(c).replace(/GAS_URL:'[^']*'/,"GAS_URL:'http://localhost:8123/exec'");r.setHeader('Content-Type',MT[f.split('.').pop()]||'text/plain');r.end(c)}).listen(8123);
