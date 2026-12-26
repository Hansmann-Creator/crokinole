// node ruckeln.js ordner wer... : springt eine Hand oder ein Finger? Alle Gesten (g0 bis g3) und Stimmungen, 60 Schritte je Sekunde, ohne Bild.
// Meldet Stellen, an denen sich die Geschwindigkeit der Hand (cm je Schritt) oder eines Fingergelenks (Radiant je Schritt) von einem Schritt zum nächsten stark ändert.
// Die einzelnen Gesten lassen sich nur ansprechen, wenn bewegung.js window.__GESTE kennt (nur in Probefassungen), sonst laufen 120 Sekunden Ruhe.
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),fs=require('fs');const [,,dir,...wer]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const c=await b.newContext({viewport:{width:200,height:200}});
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.host!='x.test')return r.abort();const f=dir+(u.pathname=='/'?'/index.html':u.pathname);return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})});
await c.addInitScript(()=>{window.__CROK_TEST=1});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://x.test/');await p.waitForFunction(()=>window.__crok&&window.__sitz);
for(const w of wer)console.log(w,await p.evaluate(async(w)=>{const F=await import('/figuren.js'),{THREE}=__szene;await F.lade(w);const f=F.figur(THREE,w,'#c2402e'),o=new THREE.Vector3(0,60,120),aus=[];let sk=null;f.group.traverse(q=>{if(q.isSkinnedMesh&&!sk)sk=q.skeleton});const B=sk.bones.slice(-32),FI=[0,1].map(h=>B.slice(h*16+1,h*16+16));
 for(const m of ['g0','g1','g2','g3','ruhig','jubelt','autsch','winkt','klatscht','staunt','verlegen','weint','schade','zielt','kuss','zunge','duda','bizeps','lacht','kichert']){
  const ge=m[0]==='g';window.__GESTE=ge?+m[1]:m==='ruhig'?undefined:-1;const st=m==='ruhig'?120:ge?6.5:4;let t=ge||m==='ruhig'?99.98:300;f.setMood('ruhig');f.update(t,o,true);f.setMood(ge?'ruhig':m);
  const alt=[{},{}];let max=[0,0],wo=[0,0];for(let i=0;i<st*60;i++){t+=1/60;f.update(t,o);f.arme.forEach((a,h)=>{const q=alt[h],P=a.hand.m.position,v=q.p?P.clone().sub(q.p):null;if(v&&q.v){const d=v.distanceTo(q.v);if(i>3&&d>max[0]){max[0]=d;wo[0]=i/60}}q.v=v;q.p=P.clone();
   FI[h].forEach((k,j)=>{const w=q['w'+j],x=k.quaternion.angleTo(w||k.quaternion);if(w&&i>3&&Math.abs(x-(q['x'+j]||0))>max[1]){max[1]=Math.abs(x-(q['x'+j]||0));wo[1]=i/60}q['x'+j]=x;q['w'+j]=k.quaternion.clone()})})}
  if(max[0]>.45||max[1]>.12)aus.push(m+' Hand '+max[0].toFixed(2)+'@'+wo[0].toFixed(1)+' Finger '+max[1].toFixed(2)+'@'+wo[1].toFixed(1))}
 return aus.join('\n  ')||'ruhig'},w));await b.close()})()
