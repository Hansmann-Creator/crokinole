const L=require('./lib.js'),fs=require('fs');(async()=>{const root=process.argv[2],port=+process.argv[3],out=process.argv[4];fs.mkdirSync(out,{recursive:true});const s=await L.serve(root,port),b=await L.launch();
const init=()=>{let z=1e4;performance.now=()=>z;window.__vor=(d)=>{z+=d};let a=7;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
for(const [n,w,h] of [['hoch',300,650],['quer',650,300]]){const p=await L.page(b,`http://localhost:${port}/`,{w,h,init});
await p.addStyleTag({content:'#app>*:not(#gl){display:none!important}*{animation:none!important;transition:none!important}'}).catch(()=>{});
await p.evaluate(()=>{window.fr=(n)=>{for(let i=0;i<n;i++){__vor(16.7);__crok.tick(1/60);__sitz.schritt(performance.now())}};window.mal=(n)=>{for(let i=0;i<n;i++)__crok.render()}});
const bild=async(name,fn,arg)=>{const u=await p.evaluate(([f,a])=>{const r=(0,eval)('('+f+')')(a);const R=__szene.renderer;R.info.autoReset=false;__szene.dirty();mal(3);R.info.reset();mal(1);return [document.getElementById('gl').toDataURL('image/png'),R.info.render.triangles,R.info.render.calls]},[fn.toString(),arg]);fs.writeFileSync(`${out}/${n}-${name}.png`,Buffer.from(u[0].split(',')[1],'base64'));console.log(n,name,u[1],u[2])};
await bild('menue',()=>{fr(150);mal(45)});
await bild('zug',()=>{__crok.startLocal();fr(200);mal(5)});
const cs=(o)=>bild(o.n,(o)=>{Object.assign(__szene.cs,o.c);fr(260)},o);
await cs({n:'links',c:{sxT:-1}});await cs({n:'rechts',c:{sxT:1}});await cs({n:'oben',c:{sxT:0,elT:1.3}});await cs({n:'tief',c:{sxT:-.5,elT:0.05,fwT:0}});
await bild('neu',()=>{document.getElementById('glocke').click();document.getElementById('btnMenu').click();document.getElementById('mNeu').click();fr(120)});
await p.close()}
await b.close();s.close();process.exit()})()
