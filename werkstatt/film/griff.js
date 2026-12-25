// node griff.js ordner wer aus.jpg : Menü, Hand am Stein (fünf Phasen), eigene Figur beim Emote
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),fs=require('fs');const [,,dir,w,aus]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.host!='x.test')return r.abort();const f=dir+(u.pathname=='/'?'/index.html':u.pathname);return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})});
await c.addInitScript(f=>{window.__CROK_TEST=1;window.__CROK_MENU=1;localStorage.setItem('crokinole.settings.v5',JSON.stringify({fig:f}))},w);
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&!/404|ERR_FAILED/.test(m.text())&&console.log('K',m.text().slice(0,500)));await p.goto('http://x.test/');await p.waitForFunction(()=>window.__crok&&window.__sitz);await p.waitForTimeout(2500);
const L=[];const shot=async()=>L.push(await p.screenshot({type:'jpeg',quality:88}));
await p.evaluate(()=>{for(let i=0;i<5;i++)__sitz.schritt(performance.now()+i*30);__szene.dirty();__crok.render()});await shot();
await p.evaluate(()=>{document.getElementById('menu').classList.remove('open');__crok.startSolo();for(let i=0;i<20;i++){__crok.tick(1/60)}});
await p.evaluate(async w=>{const F=await import('/figuren.js'),{THREE,scene,TABLE_Y}=__szene;await F.lade(w);const a=__sitz.aktuell();if(a)a.group.visible=false;const f=window.__f=F.figur(THREE,w,'#c2402e');f.group.position.set(4,TABLE_Y,-64);f.group.scale.setScalar(.92);scene.add(f.group);f.update(0,__szene.cam.position,true);window.__T=0},w);
for(const [art,x,z] of[['traegt',19,-51],['schiebt',-14,-26],['lauert',12,-27],['spannt',12,-27],['schnippt',12,-27]]){await p.evaluate(([art,x,z])=>{const {THREE}=__szene,r=Math.hypot(x,z),m=window.__st||(window.__st=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,1,24),new THREE.MeshStandardMaterial({color:'#c2402e'})));__szene.scene.add(m);const y=art=='traegt'?2:.5;m.position.set(x,y,z);f=__f;f.setGreif({art,p:new THREE.Vector3(x,y,z),hin:new THREE.Vector3(-x/r,0,-z/r)});const n=art=='schnippt'?10:80;for(let i=0;i<n;i++){__T+=1/60;f.update(__T,__szene.cam.position)}__szene.dirty();__crok.render()},[art,x,z]);await shot()}
await p.evaluate(()=>{__f.setGreif(null);__f.group.visible=false;__st.visible=false;__sitz.aktuell().group.visible=true;__sitz.eigenes(5);const o=performance.now.bind(performance);let T=o();const e=T+1300;performance.now=()=>T;while(T<e){T+=33;__sitz.schritt(T)}__szene.dirty();__crok.render();performance.now=o});await shot();
L.forEach((x,i)=>fs.writeFileSync(`/tmp/gr_${w}_${i}.jpg`,x));await b.close();require('child_process').execFileSync('/opt/bl/bin/python',['-c',`
from PIL import Image
L=[Image.open(f'/tmp/gr_${w}_{i}.jpg') for i in range(${L.length})];a=Image.new('RGB',(390*len(L),844))
for i,q in enumerate(L):a.paste(q,(i*390,0))
a.resize((a.width*7//10,a.height*7//10)).save('${aus}')`])})()
