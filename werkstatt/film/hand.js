// node figur.js spielordner wer aus.jpg Breite Höhe "stimmung[:sekunden[:winkel[:nah]]]" ... : Figur in der echten Stube, je Stimmung ein Bild, als Bogen
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),fs=require('fs');const [,,dir,w,aus,W=420,H=520,...ST]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:+W,height:+H},deviceScaleFactor:+(process.env.DPR||1.5)});
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.host!='x.test')return r.abort();const f=dir+(u.pathname=='/'?'/index.html':u.pathname);return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})});
await c.addInitScript(f=>{window.__CROK_TEST=1;localStorage.setItem('crokinole.settings.v5',JSON.stringify({fig:f}))},w);
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&!/404|ERR_FAILED/.test(m.text())&&console.log('K',m.text().slice(0,900)));
await p.goto('http://x.test/');await p.waitForFunction(()=>window.__crok&&window.__sitz);
const r=await p.evaluate(async([w,ST])=>{const F=await import('/figuren.js'),{THREE,scene,cam,TABLE_Y}=__szene;await F.lade(w);const t0=performance.now();const f=F.figur(THREE,w,'#c2402e');const bau=performance.now()-t0;
 __crok.startSolo&&__crok.startSolo();for(let i=0;i<10;i++){__crok.tick(1/60);__sitz.schritt(performance.now()+i*17)}
 const alt=__sitz.aktuell();if(alt)alt.group.visible=false;f.group.position.set(4,TABLE_Y,-64);f.group.scale.setScalar(.92);scene.add(f.group);window.__f=f;let n=0;f.group.traverse(o=>{if(o.isMesh)n+=o.geometry.index?o.geometry.index.count/3:o.geometry.attributes.position.count/3});
 const h=(f.scheitel||72)*.92;window.__bild=(q)=>{let [m,s=1.2,wi=0,nah=0]=q.split(':');s=+s;wi=+wi;nah=+nah;const z=new THREE.Vector3(4,TABLE_Y+h*(nah?.62:.47),nah?-68:-62),d=(nah?h*.62:h*1.12)/2/Math.tan(.14);cam.clearViewOffset();cam.fov=.28*180/Math.PI*(innerWidth<innerHeight*.8?1.15:1);cam.aspect=innerWidth/innerHeight;const o=new THREE.Vector3(0,d*.2,d).applyAxisAngle(new THREE.Vector3(0,1,0),wi*Math.PI/180).add(z);
  const st=()=>{cam.position.copy(o);cam.lookAt(z);cam.updateProjectionMatrix();cam.updateMatrixWorld(true)};st();f.setMood('ruhig');let t=100;f.update(t,o,true);f.setMood(m);for(let i=0;i<s*60;i++){t+=1/60;f.update(t,o)}
  if(nah==2){const m=new THREE.Vector3();f.group.updateMatrixWorld(true);f.arme.forEach(a=>m.addScaledVector(new THREE.Vector3(0,0,4).applyQuaternion(a.q).add(a.p),.5));f.group.localToWorld(m);const v=+(q.split(':')[4]||44);const dd=v/2/Math.tan(.14);o.set(0,dd*(+(q.split(":")[5]||.42)),dd).applyAxisAngle(new THREE.Vector3(0,1,0),wi*Math.PI/180).add(m);z.copy(m)}__szene.dirty();for(let i=0;i<3;i++)__szene.ofen.schritt();st();__crok.render();st();__crok.render();return document.getElementById('gl').toDataURL('image/jpeg',.92)};return {bau:Math.round(bau),dreiecke:n}},[w,ST]);
console.log(w,JSON.stringify(r));const L=[];for(const q of ST)L.push(Buffer.from((await p.evaluate(x=>__bild(x),q)).split(',')[1],'base64'));L.forEach((x,i)=>fs.writeFileSync(`/tmp/fg_${i}.jpg`,x));await b.close();
require('child_process').execFileSync('/opt/bl/bin/python',['-c',`
from PIL import Image
import sys
n=${L.length};L=[Image.open(f'/tmp/fg_{i}.jpg') for i in range(n)];k=min(n,${process.env.SP||5});z=-(-n//k);b,h=L[0].size;a=Image.new('RGB',(b*k,h*z))
for i,q in enumerate(L):a.paste(q,(i%k*b,i//k*h))
a.save(sys.argv[1],quality=90)`,aus])})()
