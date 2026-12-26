// node hfkurz.js ordner wer aus.jpg: High Five, die eigene Hand als Bildfolge (GEG=figur gegenüber)
const s='0',{chromium}=require('/opt/node22/lib/node_modules/playwright'),fs=require('fs');const [,,dir,w,aus,W=390,H=844]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const c=await b.newContext({viewport:{width:+W,height:+H},deviceScaleFactor:1});
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.host!='x.test')return r.abort();const f=dir+(u.pathname=='/'?'/index.html':u.pathname);return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})});
if(process.env.GEG)await c.route('**/sitz.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(dir+'/sitz.js','utf8').replace('andere = (w) => (',`andere = (w) => (w ? '${process.env.GEG}' : `)}));
await c.addInitScript(f=>{window.__CROK_TEST=1;window.__CROK_MENU=1;localStorage.setItem('crokinole.settings.v5',JSON.stringify({ver:6,name:'T',nameGefragt:true,katze:2,fig:f}))},s=='1'?(process.env.ICH||'santa'):w);
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.stack));await p.goto('http://x.test/');await p.waitForFunction(()=>window.__crok&&window.__sitz);await p.waitForTimeout(1200);
await p.evaluate(async([w,s])=>{document.getElementById('menu').classList.remove('open');const F=await import('/figuren.js');await F.lade(w);await F.lade('santa');__crok.startLocal();
 const o=performance.now.bind(performance);window.__TT=o();performance.now=()=>window.__TT;window.lauf=n=>{for(let i=0;i<n;i++){__TT+=1000/60;__crok.tick(1/60);__sitz.schritt(__TT)}};lauf(60)},[w,s]);
for(let i=0;i<12;i++){await p.evaluate(()=>lauf(20));await p.waitForTimeout(150)}
if(process.env.NAH)await p.evaluate(n=>{const [ex,ey,ez,tx,ty,tz,fov]=n.split(',').map(Number);Object.defineProperty(__szene.view,'pose',{get:()=>({k:1,e:[ex,ey,ez],t:[tx,ty,tz],fov}),set(){}})},process.env.NAH);
await p.evaluate(()=>{const st=setTimeout;window.setTimeout=(f,ms=0)=>{(window.Q=window.Q||[]).push({f,t:__TT+ms});return 0};const l=lauf;window.lauf=n=>{for(let i=0;i<n;i++){for(const q of (window.Q||[]).filter(q=>q.t<=__TT)){Q.splice(Q.indexOf(q),1);q.f()}l(1)}};__schlag.schlage(0)});const L=[];
for(const n of [18,14,8,8,5,4,4,4,8,12,10,10]){await p.evaluate(n=>{lauf(n);__szene.dirty();__crok.render()},n);L.push(await p.screenshot({type:'jpeg',quality:88}))}
L.forEach((x,i)=>fs.writeFileSync(`/tmp/hk${process.env.T||""}${s}_${String(i).padStart(2,0)}.jpg`,x));await b.close();require('child_process').execSync(`montage $(ls /tmp/hk${process.env.T||""}${s}_*.jpg) -tile 12x -geometry 260x+2+2 ${aus}`)})()
