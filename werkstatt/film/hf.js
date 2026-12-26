// node hf.js W H figA figB out [modus: zwei|ki|solo] : High Five mit gestellter Uhr
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),fs=require('fs');const [,,W,H,fa,fb,out,modus='zwei']=process.argv,dir='/home/user/crokinole';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:+W,height:+H}});
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.host=='x.test'){const f=dir+(u.pathname=='/'?'/index.html':u.pathname);return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})}return r.abort()});
await c.addInitScript(()=>{window.__CROK_TEST=1;window.__CROK_MENU=1;const bc=new BroadcastChannel('raum'),me=Math.random().toString(36).slice(2),pr={},peers={};let cb=null;const out=()=>cb&&cb({peers:[{id:me,sameTab:true,kind:'viewer',presence:pr},...Object.entries(peers).map(([id,p])=>({id,sameTab:false,kind:'viewer',presence:p}))]});
 bc.onmessage=e=>{const n=!peers[e.data.id];peers[e.data.id]=e.data.pr;if(n)bc.postMessage({id:me,pr});out()};
 window.claude={use:async()=>({connected:()=>true,presence:async p=>{Object.assign(pr,JSON.parse(JSON.stringify(p)));bc.postMessage({id:me,pr});out()},onPeers:f=>{cb=f;out()},onConnection:()=>{}})};
 let off=0;const q=[],st=setTimeout.bind(window);window.__uhr=0;window.__vor=ms=>{off+=ms;for(const t of q.slice().sort((a,b)=>a.t-b.t))if(t.t<=off&&q.includes(t)){q.splice(q.indexOf(t),1);t.f()}};performance.now=()=>off;
 window.__falsch=()=>{window.setTimeout=(f,ms=0)=>{const o={f,t:off+ms,id:1e6+q.length+Math.random()};q.push(o);return o.id};const ct=clearTimeout.bind(window);window.clearTimeout=id=>{const i=q.findIndex(o=>o.id===id);i>=0?q.splice(i,1):ct(id)}}});
const pg=async()=>{const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&!/404|ERR_FAILED/.test(m.text())&&console.log('KONS',m.text().slice(0,300)));await p.goto('http://x.test/');await p.waitForFunction(()=>window.__crok&&window.__sitz&&window.__schlag);await p.evaluate(()=>{__falsch();const k=__crok.snd.klatsch.bind(__crok.snd);window.__kl=[];__crok.snd.klatsch=()=>{__kl.push(Math.round(performance.now()));k()}});return p};
const A=await pg(),B=modus=='zwei'?await pg():null,P=B?[A,B]:[A];
const lauf=async s=>{const n=Math.round(s*60);for(let i=0;i<n;i+=6)for(const p of P)await p.evaluate(k=>{for(;k--;){__vor(1000/60);__crok.tick(1/60);__sitz.schritt(performance.now())}},Math.min(6,n-i))};
for(const [p,f] of [[A,fa],[B,fb]])if(p)await p.evaluate(f=>{document.querySelector(`#mFigur [data-w=${f}]`).click()},f);
if(B){for(const p of P){await p.evaluate(()=>document.getElementById('mOnline').click());await lauf(.3)}}else await A.evaluate(m=>{document.querySelectorAll('.ov.open').forEach(o=>o.classList.remove('open'));m=='ki'?__crok.startKi():__crok.startSolo()},modus);
await lauf(3.4);for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,150));await lauf(.1)}
const bild=async(p,n,ui)=>{if(ui){await p.evaluate(()=>{__szene.dirty();__crok.render();__crok.render()});await p.screenshot({path:out+n+'.png',timeout:90000});return}const d=await p.evaluate(()=>{__szene.dirty();for(let i=0;i<20;i++)__szene.ofen.schritt();__crok.render();__crok.render();return document.getElementById('gl').toDataURL('image/jpeg',.9)});fs.writeFileSync(out+n+'.jpg',Buffer.from(d.split(',')[1],'base64'))};
const st=(p)=>p.evaluate(()=>({mood:__sitz.aktuell().mood,offen:__schlag.offen(),arm:__sitz.eigen.laeuft(),knopf:document.getElementById('btnEmo').className,kl:__kl,jetzt:Math.round(performance.now())}));
const drueck=(p)=>p.evaluate(()=>{document.getElementById('btnEmo').click();const q=[...document.querySelectorAll('#emoBar button')].find(b=>b.textContent=='✋');q.click()});
await drueck(A);
if(B){await lauf(.5);await new Promise(r=>setTimeout(r,100));await lauf(1);console.log('Angebot B',JSON.stringify(await st(B)));if(!process.env.KURZ)await bild(B,'ang');
 await B.evaluate(()=>document.getElementById('btnEmo').click());await new Promise(r=>setTimeout(r,60));let t=0;for(const z of (process.env.KURZ?[.7,.95,1.4]:[.5,.75,.95,1.1,1.4])){await lauf(z-t);t=z;await bild(B,'b'+z);if(z==.95)await bild(A,'a'+z)}
 console.log('B',JSON.stringify(await st(B)));console.log('A',JSON.stringify(await st(A)));await lauf(2.5);
 if(!process.env.KURZ){await drueck(A);await drueck(B);await new Promise(r=>setTimeout(r,80));await lauf(1.6);console.log('beide zugleich',JSON.stringify([(await st(A)).kl,(await st(B)).kl]));await lauf(4);
 await drueck(A);await new Promise(r=>setTimeout(r,60));await lauf(6.8);console.log('keiner nimmt an',JSON.stringify([await st(A),await st(B)]));await lauf(2);console.log('danach',JSON.stringify(await st(B)))}
}else{let t=0;for(const z of [1.5,1.85,2.3]){await lauf(z-t);t=z;await bild(A,'k'+z)}console.log(JSON.stringify(await st(A)))}
await b.close()})()
