// Am Tisch: ein Gerät flach in der Mitte. Ganze Runde mit simulierten Fingern: gleicher Wisch von beiden Seiten, fremde Berührungen, Umsehen,
// Pause, Ergebnis, Menü. Aufruf: node tisch.js <Breite> <Höhe> <Bilder-Vorsatz> [dpr], etwa 390 844 /tmp/t. PW = Pfad zu playwright.
const {chromium}=require(process.env.PW||'/opt/node-tools/node_modules/playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=require('path').resolve(__dirname,'../..'),T={'.html':'text/html','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json'};
const L={};L.start=async(w,h,port,extra={})=>{const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(fs.readFileSync(f))}).listen(port);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:extra.dpr||1.5,hasTouch:true,isMobile:true});await c.route('**/fonts.g*/**',r=>r.abort());
await c.addInitScript(()=>{window.__CROK_TEST=true;window.__CROK_MENU=true;window.__CROK_BROKERS=['ws://localhost:1']});
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message,e.stack.split('\n')[1]));
await p.goto(`http://localhost:${port}/`);await p.waitForFunction(()=>window.__crok&&window.__sitz&&window.__tisch,null,{timeout:60000});
await p.evaluate(()=>{window.go=(s)=>{for(let i=0;i<s*60;i++)__crok.tick(1/60)};window.bild=(k=1)=>{for(let i=0;i<k;i++){__sitz.schritt(performance.now());__crok.render()}}});
return{p,b,c,end:async()=>{await b.close();srv.close()}}};
// Touch-Wisch in Bildschirmkoordinaten
L.wisch=(p,pts,id=7,prim=true)=>p.evaluate(({pts,id,prim})=>{const gl=document.getElementById('gl');const ev=(t,q,time)=>{const e=new PointerEvent(t,{pointerId:id,clientX:q[0],clientY:q[1],bubbles:true,pointerType:'touch',isPrimary:prim});Object.defineProperty(e,'timeStamp',{value:time});gl.dispatchEvent(e)};let t=performance.now();ev('pointerdown',pts[0],t);for(const q of pts.slice(1)){t+=q[2]||16;ev('pointermove',q,t)}ev('pointerup',pts[pts.length-1],t+4)},{pts,id,prim});
(async()=>{const [w,h,n]=[+process.argv[2],+process.argv[3],process.argv[4]];const {p,end}=await L.start(w,h,8200+(w%89),{dpr:+process.argv[5]||1.25});
const ok=(t,c,x='')=>console.log(c?'ok  ':'FEHLER',t,x);const E=(f,a)=>p.evaluate(f,a);let i=0;const shot=async(t)=>{await E(()=>bild(2));await p.waitForTimeout(450);await E(()=>{go(.02);bild(1)});await p.screenshot({path:`${n}-${t}.png`})};
p.setDefaultTimeout(6000);await E(()=>go(1));await p.click('#mNeu'); await p.click('#mDa'); await p.click('#mTisch'); await p.click('#mLos');await E(()=>{go(1.5);bild(40)});
// Schuss: von hinter dem Stein durch ihn zur Mitte, Tempo in px/s
const ziel=()=>E(()=>{const c=__crok,d=c.discPx(),W=innerWidth/2,H=innerHeight/2,dx=W-d.x,dy=H-d.y,l=Math.hypot(dx,dy);return{x:d.x,y:d.y,ux:dx/l,uy:dy/l}});
const schuss=async(v,id=7,prim=true)=>{await E(()=>{if(__crok.G.mode!=='flick')__crok.setMode('flick')});const z=await ziel(),P=[];for(let k=-4;k<=4;k++)P.push([z.x+z.ux*k*v*.016,z.y+z.uy*k*v*.016]);await L.wisch(p,P,id,prim);return E(()=>{const d=__crok.world().discs.find(d=>Math.hypot(d.vx,d.vz)>1);return d?{o:d.owner,v:Math.hypot(d.vx,d.vz)}:null})};
// Fremde Berührung: Spieler 1 wischt in seiner Hälfte, während 0 dran ist
{const z=await ziel(),W=w,H=h,P=[];for(let k=-4;k<=4;k++){const x=z.x+z.ux*k*20,y=z.y+z.uy*k*20;P.push([W-x,H-y])}await L.wisch(p,P,3,true);ok('Wisch der anderen Person zählt nicht',await E(()=>__crok.G.phase==='aim'))}
// Fremder Finger liegt auf, der eigene ist nicht der erste
await E(([w,h])=>{const g=document.getElementById('gl');const land=w>h;g.dispatchEvent(new PointerEvent('pointerdown',{pointerId:3,clientX:land?60:w/2,clientY:land?h/2:90,isPrimary:true,bubbles:true}));const q=land?[w-150,h*.8]:[w*.8,h-150];g.dispatchEvent(new PointerEvent('pointerdown',{pointerId:4,clientX:q[0],clientY:q[1],isPrimary:false,bubbles:true}))},[w,h]);
const a=await schuss(2600,9,false);ok('Schuss trotz fremdem Finger und Handballen',a&&a.o===0,JSON.stringify(a));
await E(()=>{const g=document.getElementById('gl');for(const i of [3,4])g.dispatchEvent(new PointerEvent('pointerup',{pointerId:i,bubbles:true}));go(8)});
ok('Seite gewechselt',await E(()=>__crok.M().turn===1&&__crok.seat()===1&&__crok.TI.seite===1&&__crok.G.phase==='aim'));
const b=await schuss(2600);ok('gleicher Wisch, gleicher Schuss',a&&b&&b.o===1&&Math.abs(a.v-b.v)<.5,JSON.stringify(b));await E(()=>go(8));await shot('spiel');
// umsehen Spieler 0 und 1
for(const s of [0,1]){ok('Zug beginnt mit Umsehen '+s,await E(()=>__crok.G.mode==='view'));
 const f=await E(([s])=>{const D=__szene.drehung(s)*Math.PI/180;return [-Math.sin(D)*-1,-Math.cos(D)]},[s]); // "weg vom Spieler" auf dem Schirm
 const c=[w/2+30,h/2+20],P=[];for(let k=0;k<12;k++)P.push([c[0]+f[0]*k*14,c[1]+f[1]*k*14]);await L.wisch(p,P,5);await E(()=>go(.8));
 ok('Blick geneigt '+s,await E(()=>__crok.cs.el<1.1),await E(()=>__crok.cs.el.toFixed(2)));await E(()=>bild(3));await p.waitForTimeout(1500);await shot('blick'+s);
 await p.click(`.tS.s${s} .tEmoAuf`);await E(()=>go(.1));if(s)await shot('emo');await p.click(`.tS.s${s} .tZu`);await E(()=>go(.1));
 await p.click(`.tS.s${s} .tUm`);const r=await schuss(1500);ok('Schuss aus geneigtem Blick '+s,r&&r.o===s,JSON.stringify(r));await E(()=>go(8))}
ok('zurück oben, gemerkte Neigung gilt',await E(()=>__crok.TI.seite===0&&__crok.cs.el<1.1&&__crok.G.phase==='aim'));
await E(()=>{__szene.resetView();go(1)});
await p.click('.tS.s0 .tEmoAuf');await E(()=>go(.1));await p.click('.tS.s0 .tEmo button:nth-child(6)');await p.click('.tS.s1 .tMenu');await E(()=>go(.1));await shot('pause');
await p.locator('.tS.s1 .tWahl button',{hasText:'Einstellungen'}).click();await shot('einst');ok('Einstellungen offen',await p.isVisible('#sensPanel'));await L.wisch(p,[[w/2,h/2]],5);
await E(()=>go(.1));await p.click('.tS.s1 .tMenu');await E(()=>go(.1));await p.locator('.tS.s1 .tWahl button',{hasText:'Menü'}).click();await E(()=>go(1.5));await shot('menu');ok('Menü normal',await E(()=>!__szene.tisch()&&!document.getElementById('app').classList.contains('amTisch')));
await p.click('#mResume');await E(()=>go(1));ok('weiter am Tisch',await E(()=>__szene.tisch()&&__crok.G.phase==='aim'));
// Runde zu Ende spielen
for(let k=0;k<20&&await E(()=>__crok.M().phase==='play');k++){const r=await schuss(1300+(k*337)%900);if(!r)console.log('kein Schuss',k);await E(()=>go(7))}
await E(()=>go(3));await shot('ende');ok('Ergebnis an beiden Enden',await p.locator('.tBlatt h3').count()===2&&!(await p.isVisible('#round')),(await p.locator('.tBlatt').allTextContents()).join(' | '));
await p.locator('.tS.s1 .tWahl .haupt').click();await E(()=>go(.2));await shot('wartet');ok('eine Seite allein geht nicht weiter',await E(()=>__crok.M().phase==='roundEnd')&&/^Warte auf /.test(await p.textContent('.tS.s1 .tWahl .haupt'))&&/ist bereit/.test(await p.textContent('.tS.s0 .tBlatt')));await p.locator('.tS.s0 .tWahl .haupt').click();await E(()=>go(2));ok('nächste Runde, Rot beginnt',await E(()=>__crok.M().round===2&&__crok.M().turn===1&&__crok.TI.seite===1));
await E(()=>{const M=__crok.M();M.round=4;M.pts=[4,2];M.left=[0,0];M.phase='play';__crok.finishRound();__crok.showRound();go(1)});await shot('sieg');
await p.locator('.tS.s0 .tWahl button',{hasText:'Menü'}).click();await E(()=>go(1));ok('Menü nach Ende',await p.isVisible('#menu'));
await p.click('#mNeu'); await p.click('#mDa'); await p.click('#mLocal'); await p.click('#mLos');await E(()=>go(2));ok('Im Wechsel wie bisher',await E(()=>!__szene.tisch()&&__crok.G.phase==='aim'&&__crok.cs.el<.5));await shot('wechsel');
await end()})().catch(e=>{console.log(String(e).slice(0,600));process.exit(1)})
