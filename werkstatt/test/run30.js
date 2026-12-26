// Spielername: Frage beim ersten Mal, Säuberung, Ändern im Menü. Aufbau wie run29 (Server auf 8767, broker.js auf 1886).
const {chromium}=require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:360,height:640}});await c.route('**/fonts.g*/**',r=>r.abort());await c.addInitScript(()=>{window.__CROK_TEST=true;window.__CROK_MENU=true;window.__CROK_NAME=true;window.__CROK_BROKERS=['ws://localhost:1886']});
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));const ok=(n,x)=>console.log(x?'ok  ':'FEHLER',n);
await p.goto('http://localhost:8767/crokinole/');await p.waitForFunction(()=>window.__crok&&window.__sitz,null,{timeout:60000});
await p.click('#mNeu'); await p.click('#mOnline'); await p.click('#mLos');ok('Beim ersten Mal wird gefragt',await p.isVisible('#nameKarte'));await p.screenshot({path:'/tmp/n1.png'});
await p.fill('#nameIn','  <b>Tho & mas der Erste');await p.click('#nameGo');ok('danach im Warteraum',await p.isVisible('#lobby'));
console.log(await p.evaluate(()=>[__crok.settings.name,mName.textContent].join('|')));
await p.click('#lobbyBack');await p.click('#mNeu'); await p.click('#mOnline'); await p.click('#mLos');ok('kein zweites Mal',await p.isVisible('#lobby'));await p.click('#lobbyBack');
await p.click('#mNameK');await p.fill('#nameIn','Thomas');await p.click('#nameGo');ok('Ändern im Menü',await p.isVisible('#menu')&&await p.textContent('#mName')==='Thomas');
await p.evaluate(()=>{__sitz.schritt(performance.now())});await p.waitForTimeout(1500);await p.evaluate(()=>{for(let i=0;i<60;i++)__crok.tick(1/60);__sitz.schritt(performance.now());__crok.render()});await p.screenshot({path:'/tmp/n2.png'});await p.setViewportSize({width:800,height:380});await p.waitForTimeout(500);await p.evaluate(()=>{for(let i=0;i<60;i++)__crok.tick(1/60);__crok.render()});await p.screenshot({path:'/tmp/n3.png'});await b.close()})().catch(e=>{console.error(String(e));process.exit(1)});
