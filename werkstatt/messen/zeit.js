const L=require('./lib.js');(async()=>{const root=process.argv[2],port=+process.argv[3];const s=await L.serve(root,port),b=await L.launch();const ctx=await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await L.page(b,`http://localhost:${port}/`,{ctx});
await p.evaluate(()=>{const S=__szene,R=S.renderer,gl=R.getContext(),px=new Uint8Array(4);R.info.autoReset=false;window.nowx=performance.now();window.fr=(n)=>{for(let i=0;i<n;i++){__crok.tick(1/60);nowx+=16.7;__sitz.schritt(nowx)}};
const fin=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
window.zeit=(n,f)=>{const a=[];for(let i=0;i<n;i++){fin();const t=performance.now();f();fin();a.push(performance.now()-t)}a.sort((x,y)=>x-y);return +a[n>>1].toFixed(0)};
window.lauf=()=>{const o={};const T=S.scene.children;
 o.ganz=zeit(5,()=>__crok.render());o.dirty=zeit(3,()=>{S.dirty();__crok.render()});
 const rt=new S.THREE.WebGLRenderTarget(R.domElement.width,R.domElement.height,{type:S.THREE.HalfFloatType,samples:4});
 const nur=()=>{R.setRenderTarget(rt);R.render(S.scene,S.cam);R.setRenderTarget(null)};R.shadowMap.needsUpdate=false;
 for(let i=0;i<30;i++)__crok.render();
 o.szene=zeit(5,nur);
 const g={immer:S.stube.immer,fest:S.stube.fest,raum:S.stube.raum,raumFest:S.stube.raumFest,amTisch:S.stube.amTisch,figur:__sitz.aktuell().group,brett:null};
 for(const k in g){const l=g[k]?[g[k]]:T.filter(x=>x.isMesh);const v=l.map(x=>x.visible);l.forEach(x=>x.visible=false);o['ohne '+k]=zeit(3,nur);l.forEach((x,i)=>x.visible=v[i])}
 R.shadowMap.enabled=true;
 for(const st of [2,1,0]){const a=S.nach.stufe;S.nach.stufe=st;o['stufe'+st]=zeit(3,()=>__crok.render());S.nach.stufe=a}
 rt.dispose();return o}});
console.log(await p.evaluate(()=>[__szene.renderer.domElement.width,__szene.renderer.domElement.height].join()));
await p.evaluate(()=>{__crok.startLocal();fr(200);for(let i=0;i<45;i++){fr(4);__crok.render()}});console.log('Zug',JSON.stringify(await p.evaluate(()=>lauf())));
await p.screenshot({path:process.argv[4]||'/tmp/t/b/zug.png'}).catch(()=>{});
await b.close();s.close();process.exit()})()
