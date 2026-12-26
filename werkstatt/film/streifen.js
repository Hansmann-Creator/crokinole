// node streifen.js ordner wer aus.jpg stimmung[@halten] ... : jede Stimmung als Bildfolge ('schuss': schieben, zielen, spannen, schnippen, nachschauen), eine Zeile je Stimmung; danach zurück zur Ruhe (ZEITEN=… Sekunden, ENDE=ab wann wieder ruhig, WI=Winkel, W/H=Bildgröße)
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),fs=require('fs');const [,,dir,w,aus,...ST]=process.argv,W=+(process.env.W||200),H=+(process.env.H||230);
const Z=(process.env.ZEITEN||'0.05,0.12,0.2,0.3,0.42,0.56,0.75,1,1.3,1.65,2.05,2.4,2.55,2.75,3.1').split(',').map(Number),ENDE=+(process.env.ENDE||2.45);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1});
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.host!='x.test')return r.abort();const f=dir+(u.pathname=='/'?'/index.html':u.pathname);return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})});
await c.addInitScript(f=>{window.__CROK_TEST=1;localStorage.setItem('crokinole.settings.v5',JSON.stringify({fig:f}))},w);
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.stack));p.on('console',m=>m.type()=='error'&&!/404|ERR_FAILED/.test(m.text())&&console.log('K',m.text().slice(0,900)));
await p.goto('http://x.test/');await p.waitForFunction(()=>window.__crok&&window.__sitz);
await p.evaluate(async([w,W,H,WI])=>{const F=await import('/figuren.js'),{THREE,scene,renderer,TABLE_Y}=__szene;await F.lade(w);const f=F.figur(THREE,w,'#c2402e');
 for(let i=0;i<4;i++){__crok.tick(1/60)}window.__f=f;f.group.traverse(q=>{const m=q.material;if(m&&m.userData.film)m.userData.film.value=1});
 const S2=new THREE.Scene();S2.background=new THREE.Color("#8f8a84");S2.environment=scene.environment;scene.traverse(o=>{});const L=[];scene.traverse(o=>{if(o.isLight)L.push(o)});for(const l of L){const k=l.clone();S2.add(k);if(l.target){k.target=l.target.clone();S2.add(k.target)}k.castShadow=false}
 const tisch=new THREE.Mesh(new THREE.BoxGeometry(140,2,60),new THREE.MeshStandardMaterial({color:'#8a4f2a'}));tisch.position.set(4,TABLE_Y-1,-34);S2.add(tisch);
 f.group.position.set(4,TABLE_Y,-64);f.group.scale.setScalar(.92);S2.add(f.group);const h=(f.scheitel||72)*.92,cam=new THREE.PerspectiveCamera(16,W/H,10,900),z=new THREE.Vector3(4,TABLE_Y+h*.6,-60),d=h*1.42/2/Math.tan(8*Math.PI/180);
 const o=new THREE.Vector3(0,d*.2,d).applyAxisAngle(new THREE.Vector3(0,1,0),WI*Math.PI/180).add(z);cam.position.copy(o);cam.lookAt(z);cam.updateMatrixWorld(true);window.__t=100;f.setMood('ruhig');f.update(__t,o,true);
 const rt=()=>{renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.setRenderTarget(null);renderer.setPixelRatio(1);renderer.setSize(W,H,false);renderer.render(S2,cam);return document.getElementById('gl').toDataURL('image/jpeg',.9)};
 const schuss=(T)=>{const art=T<.7?'schiebt':T<1.2?'lauert':T<1.9?'spannt':T<2.3?'schnippt':null;if(art===schuss.a)return;schuss.a=art;if(!art){f.setMood('ruhig');return f.setGreif(null)}f.setGreif({art,p:new THREE.Vector3(12,TABLE_Y+7.5,-42),hin:new THREE.Vector3(-.3,0,.95).normalize()})};
 window.__zeile=(m,Z,ENDE)=>{f.setMood('ruhig');for(let i=0;i<90;i++){__t+=1/60;f.update(__t,o)}const aus=[];const t0=__t;f.setMood(m==='schuss'?'zielt':m);let zu=false;for(const q of Z){while(__t-t0<q-1e-6){if(m==='schuss')schuss(__t-t0);if(!zu&&__t-t0>=ENDE){zu=true;f.setMood('ruhig')}__t+=1/60;f.update(__t,o)}aus.push(rt())}return aus}},[w,W,H,+(process.env.WI||0)]);
const n=[];for(const m of ST){const L=await p.evaluate(([m,Z,E])=>__zeile(m,Z,E),[m,Z,ENDE]);L.forEach((x,i)=>{const f=`/tmp/st_${w}_${m}_${String(i).padStart(2,0)}.jpg`;fs.writeFileSync(f,Buffer.from(x.split(',')[1],'base64'));n.push(f)})}
await b.close();require('child_process').execFileSync('montage',[...n,'-tile',Z.length+'x','-geometry','+0+0',aus])})()
