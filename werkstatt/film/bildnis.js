// node bildnis.js spielordner aus-ordner figur ... : Bildchen fürs Menü (180 x 180, brauner Grund, blaue Teamfarbe)
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),fs=require('fs'),cp=require('child_process');const [,,dir,aus,...FIG]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:360,height:360},deviceScaleFactor:1.5});
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.host!='x.test')return r.abort();const f=dir+(u.pathname=='/'?'/index.html':u.pathname);return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})});
await c.addInitScript(()=>{window.__CROK_TEST=1});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://x.test/');await p.waitForFunction(()=>window.__crok&&window.__sitz);
await p.evaluate(()=>{__crok.startSolo&&__crok.startSolo();for(let i=0;i<10;i++){__crok.tick(1/60);__sitz.schritt(performance.now()+i*17)}});
for(const w of FIG){const d=await p.evaluate(async([w])=>{const F=await import('/figuren.js'),{THREE,scene,cam,TABLE_Y}=__szene;await F.lade(w);const f=F.figur(THREE,w,'#1f6fc4'),g=f.group;const alt=__sitz.aktuell();if(alt)alt.group.visible=false;
 g.position.set(4,TABLE_Y,-64);scene.add(g);const o=new THREE.Vector3(),z=new THREE.Vector3();const weg=[];
 // nur die Figur zeigen, Lichter behalten
 scene.traverse(m=>{if((m.isMesh||m.isSprite||m.isPoints||m.isLine)&&m.visible){let q=m;while(q&&q!==g)q=q.parent;if(!q){weg.push([m,m.layers.mask]);m.layers.mask=0}}});
 const H={santa:[.72,.58],frida:[.72,.58],oskar:[.74,.52],baer:[.71,.62],hase:[.68,.66],katze:[.75,.56],rentier:[.72,.56],fuchs:[.76,.46]}[w],h=f.scheitel||72;z.set(4,TABLE_Y+h*H[0],-66);const dd=h*H[1]/2/Math.tan(.14);cam.clearViewOffset();cam.fov=.28*180/Math.PI;cam.aspect=1;o.copy(z).add({x:0,y:dd*.06,z:dd});cam.position.copy(o);cam.lookAt(z);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 f.setMood('ruhig');let t = w === 'hase' ? 114 : 100;f.update(t,o,true);for(let i=0;i<60;i++){t+=1/60;f.update(t,o)}
 const bg=scene.background,fo=scene.fog;scene.background=new THREE.Color('#5b3a22');scene.fog=null;const st=()=>{cam.position.copy(o);cam.lookAt(z);cam.updateProjectionMatrix();cam.updateMatrixWorld(true)};__szene.dirty();for(let i=0;i<3;i++)__szene.ofen.schritt();st();__crok.render();st();__crok.render();const u=document.getElementById('gl').toDataURL('image/png');scene.background=bg;scene.fog=fo;for(const [m,k] of weg)m.layers.mask=k;scene.remove(g);return u},[w]);
 fs.writeFileSync('/tmp/bn.png',Buffer.from(d.split(',')[1],'base64'));cp.execFileSync('convert',['/tmp/bn.png','-resize','180x180','-quality','88',`${aus}/${w}.jpg`])}
await b.close()})();
