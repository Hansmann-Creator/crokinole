// node stage.js ordner vorsatz [B H] : Menü, Gegenüberstellung und Siegesfeier mit fuchs gegen Computer
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),fs=require('fs');const [,,dir,vor,W=390,H=844]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const c=await b.newContext({viewport:{width:+W,height:+H},deviceScaleFactor:1.5});
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.host!='x.test')return r.abort();const f=dir+(u.pathname=='/'?'/index.html':u.pathname);return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})});
await c.addInitScript(()=>{window.__CROK_TEST=1;window.__CROK_MENU=1;window.__CROK_AUFTRITT=1;localStorage.setItem('crokinole.settings.v5',JSON.stringify({ver:6,name:'Thomas',nameGefragt:true,katze:0,fig:'fuchs'}))});
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://x.test/');await p.waitForFunction(()=>window.__crok&&window.__sitz);await p.waitForTimeout(3000);
const shot=async n=>{await p.evaluate(()=>{for(let i=0;i<3;i++){__sitz.schritt(performance.now());__szene.dirty();__crok.render()}});await p.screenshot({path:vor+n+'.jpg',type:'jpeg',quality:88})};
await shot('menue');console.log(await p.evaluate(()=>Object.keys(__crok).join(' ')));
const s=await p.evaluate(()=>{for(const k of ['startKi','startComputer','startBot'])if(__crok[k]){__crok[k]();return k}return''});console.log('start',s);
if(!s){await b.close();return}
const lauf=async(sek)=>{await p.evaluate(n=>{const o=performance.now.bind(performance);let T=(window.__TT||o());performance.now=()=>T;for(let i=0;i<n;i++){T+=50;__crok.tick(.05);__sitz.schritt(T)}window.__TT=T;performance.now=()=>window.__TT;},Math.round(sek*20))};
await lauf(.5);await p.waitForTimeout(3000);await lauf(1.4);console.log(await p.evaluate(()=>__auftritt.laeuft()));await shot('vs');await lauf(4);
await p.evaluate(()=>{const m=__crok.M();m.pts=[8,0];m.round=9;m.left=[0,0];m.phase='matchEnd';__auftritt.sieg(0,'Gewonnen')});await lauf(1.6);console.log(await p.evaluate(()=>__auftritt.laeuft()));await shot('sieg');await b.close()})()
