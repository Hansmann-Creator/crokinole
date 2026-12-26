// Fester Mitspieler und App: Code eintippen, Räume merken, Wiedersehen ohne QR-Code, Anleitung zum Installieren.
// Prüft die gebaute Seite: .github/bau.sh /tmp/seite/crokinole, einen Server mit /tmp/seite auf 8767 und test/broker.js auf 1886.
const {chromium}=require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const errs=[];let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FEHLER',n,x)};
const U='http://localhost:8767/crokinole/';
const ctx=async(ua)=>{const c=await b.newContext({viewport:{width:390,height:780},...(ua?{userAgent:ua}:{})});await c.route('**/fonts.g*/**',r=>r.abort());await c.addInitScript(()=>{window.__CROK_TEST=true;window.__CROK_MENU=true;window.__CROK_BROKERS=['ws://localhost:1899','ws://localhost:1886']});return c};
const open=async(c,url)=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|WebSocket|Failed to load/.test(m.text()))errs.push(m.text())});await p.goto(url,{timeout:90000});await p.waitForFunction(()=>!!window.__crok,null,{timeout:90000});return p};
const step=(p,n)=>p.evaluate(n=>{for(let i=0;i<n;i++)__crok.tick(1/60)},n);
const until=async(ps,f,n=100)=>{for(let i=0;i<n;i++){for(const p of ps)await step(p,6);await new Promise(r=>setTimeout(r,50));if(await f())return true}return false};
const inM=async p=>p.evaluate(()=>!!__crok.M()&&__crok.M().mode==='online'&&!!__crok.net.opp);
const st=p=>p.evaluate(()=>({code:__crok.net.code,list:JSON.parse(localStorage.getItem('crokinole.rooms.v1')||'[]'),ck:document.cookie,ov:[...document.querySelectorAll('.ov.open')].map(e=>e.id).join(),t:lobbyText.textContent,sub:mOnlineSub.textContent,hash:location.hash,path:location.pathname}));
const ca=await ctx('Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0 Mobile Safari/537.36'),cb=await ctx('Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1');
let A=await open(ca,U),B=await open(cb,U);
ok('Dateien aus dem Commit-Ordner',await A.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/game\.js/.test(r.name)).every(r=>/\/s\/[0-9a-f]{40}\//.test(r.name))));
ok('Stand im Menü',await A.evaluate(()=>!mStand.hidden&&mStand.textContent),await A.evaluate(()=>mStand.textContent));
await A.screenshot({path:'/tmp/menu.png'});
for(const [p,n] of [[A,'samsung'],[B,'ios']]){await p.click('#mMehr'); await p.click('#mApp');ok('Anleitung '+n,await p.evaluate(n=>[...document.querySelectorAll('#appInfo [data-g]')].every(e=>e.hidden!==(e.dataset.g===n)),n));await p.screenshot({path:'/tmp/app-'+n+'.png'});await p.click('#appBack')}
await A.click('#mNeu'); await A.click('#mOnline'); await A.click('#mLos');await until([A],async()=>/Warte/.test((await st(A)).t));const a=await st(A);await A.screenshot({path:'/tmp/lobby-neu.png'});
ok('Erstes Mal: Raum mit Code',/^[a-z0-9]{6}$/.test(a.code)&&a.path==='/crokinole/'&&a.list.length===0,a.code);
await B.click('#mNeu'); await B.click('#mOnline'); await B.click('#mLos');await B.fill('#codeIn','xy');await B.click('#codeForm button');await B.waitForTimeout(200);ok('Falscher Code abgelehnt',(await B.textContent('#toast')).includes('sechs'));
await B.fill('#codeIn',a.code.toUpperCase().replace(/^(...)/,'$1 '));await B.click('#codeForm button');
ok('Code eintippen verbindet',await until([A,B],async()=>await inM(A)&&await inM(B)));
await until([A,B],async()=>false,6);let sa=await st(A),sb=await st(B);ok('Beide merken sich den Raum',sa.list[0]?.code===a.code&&sb.list[0]?.code===a.code&&sb.ck.includes(a.code),JSON.stringify(sb.list)+sb.ck);
await A.close();await B.close();
// am nächsten Tag: beide öffnen nur die Adresse
A=await open(ca,U);await until([A],async()=>false,10);ok('Allein geöffnet: bleibt im Menü',(await st(A)).ov==='menu',(await st(A)).sub);
B=await open(cb,U);ok('Menü zeigt, dass der andere da ist',await until([A,B],async()=>/gerade offen/.test((await st(A)).sub)));
await A.click('#mNeu'); await A.click('#mOnline'); await A.click('#mLos');await A.screenshot({path:'/tmp/lobby-fest.png'});
ok('Einer tippt, beide spielen',await until([A,B],async()=>await inM(A)&&await inM(B)));
await A.close();await B.close();
// umgekehrt: A wartet schon, B öffnet nur
A=await open(ca,U);await A.click('#mNeu'); await A.click('#mOnline'); await A.click('#mLos');await until([A],async()=>false,5);B=await open(cb,U);ok('Einer wartet, der andere öffnet nur das Spiel',await until([A,B],async()=>await inM(A)&&await inM(B)));
await A.close();await B.close();
{
// Neuer Mitspieler, danach zurück zum alten
const A=await open(ca,U),cc=await ctx(),a={code:(await st(A)).list[0].code};await A.click('#mNeu'); await A.click('#mOnline'); await A.click('#mLos');await A.screenshot({path:'/tmp/t/lobby-fest.png'});await A.click('#linkAlles');await A.screenshot({path:'/tmp/t/lobby-alles.png',fullPage:true});await A.click('#raumNeu');const n=(await st(A)).code;ok('Neuer Raum',n!==a.code);
const C=await open(cc,U+'#spiel-'+n);ok('Link öffnen verbindet',await until([A,C],async()=>await inM(A)&&await inM(C)));await C.close();await until([A],async()=>!(await inM(A)),200);
await A.evaluate(()=>btnMenu.click());await A.click('#mNeu'); await A.click('#mOnline'); await A.click('#mLos');await A.click('#linkAlles');await A.screenshot({path:'/tmp/t/lobby-liste.png'});await A.click('#raumListe button');ok('Zurück zum früheren Mitspieler',(await st(A)).code===a.code);
// laufendes Spiel bekommt einen Link
await A.evaluate(n=>{location.hash='spiel-'+n},n);await until([A],async()=>false,3);ok('Link bei offenem Spiel',(await st(A)).code===n);
}
// iPhone-App: leerer Speicher, nur Keks
const cd=await ctx();await cd.addCookies([{name:'crokinole_raum',value:a.code,url:U}]);const D=await open(cd,U);ok('App ohne Speicher kennt den Raum aus dem Keks',(await st(D)).code===a.code&&(await st(D)).ov==='menu');
// quer
await D.setViewportSize({width:800,height:380});await D.click('#mNeu'); await D.click('#mOnline'); await D.click('#mLos');await D.waitForTimeout(500);await D.screenshot({path:'/tmp/lobby-quer.png'});
const cdp=await cd.newCDPSession(D);console.log('Installierbar:',JSON.stringify(await cdp.send('Page.getInstallabilityErrors')),JSON.stringify((await cdp.send('Page.getAppManifest')).errors),(await cdp.send('Page.getAppManifest')).url);
ok('keine Skriptfehler',!errs.length,errs.join('|'));console.log(bad?'FEHLER '+bad:'alles ok');await b.close();process.exit(bad)})().catch(e=>{console.error(e);process.exit(1)});
