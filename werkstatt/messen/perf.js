const L=require('./lib.js');(async()=>{const root=process.argv[2],port=+process.argv[3];const s=await L.serve(root,port),b=await L.launch();const p=await L.page(b,`http://localhost:${port}/`,{w:300,h:600});
await p.evaluate(()=>{const S=__szene,R=S.renderer;R.info.autoReset=false;let now=performance.now();window.fr=(n)=>{for(let i=0;i<n;i++){__crok.tick(1/60);now+=16.7;__sitz.schritt(now)}};
window.mess=(n)=>{let sh=0,tri=0,calls=0;const o=R.shadowMap.render;R.shadowMap.render=function(...a){const need=R.shadowMap.needsUpdate,t=R.info.render.triangles,c=R.info.render.calls;const r=o.apply(this,a);if(need&&R.info.render.triangles>t){sh++;window.shTri=R.info.render.triangles-t;window.shCalls=R.info.render.calls-c}return r};
for(let i=0;i<n;i++){fr(1);R.info.reset();__crok.render();tri+=R.info.render.triangles;calls+=R.info.render.calls}R.shadowMap.render=o;return{schattenbilder:sh+'/'+n,dreieckeJeBild:Math.round(tri/n),aufrufe:Math.round(calls/n),schattenDreiecke:window.shTri,schattenAufrufe:window.shCalls}};
window.cpu=(n)=>{gc&&gc();const h=performance.memory.usedJSHeapSize,t=performance.now();for(let i=0;i<n;i++){__crok.tick(1/60)}const t1=performance.now();for(let i=0;i<n;i++){now+=16.7;__sitz.schritt(now)}const t2=performance.now();return{tickMs:+((t1-t)/n).toFixed(3),figurMs:+((t2-t1)/n).toFixed(3),kBjeBild:+((performance.memory.usedJSHeapSize-h)/n/1024).toFixed(1)}}});
await p.evaluate(()=>{for(let i=0;i<40;i++){fr(1);__crok.render()}});
const E=(n,x)=>console.log(n,JSON.stringify(x));
E('Menü',await p.evaluate(()=>{fr(200);return[mess(12),cpu(400)]}));
await p.evaluate(()=>{__crok.startLocal();fr(200)});E('Eigener Zug',await p.evaluate(()=>{for(let i=0;i<25;i++){fr(8);__crok.render()}return[mess(12),cpu(400)]}));
E('Rundenende',await p.evaluate(()=>{const c=__crok,m=c.M();c.world().discs.length=0;c.G.aimDisc=null;m.tw=[2,1];m.left=[0,0];c.G.phase='wait';c.finishRound();c.showRound();fr(300);for(let i=0;i<25;i++){fr(20);__crok.render()}return[mess(12),cpu(300)]}));
console.log('mem',await p.evaluate(()=>JSON.stringify(__szene.renderer.info.memory)));await b.close();s.close()})()
