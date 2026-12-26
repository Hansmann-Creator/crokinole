const L=require('./lib.js');(async()=>{const s=await L.serve(process.argv[2],+process.argv[3]),b=await L.launch(),dauer=+process.argv[4]||60,samen=+process.argv[5]||1;
for(let lauf=0;lauf<4;lauf++){const [w,h]=[[360,740],[740,360],[820,1180],[360,640]][lauf];const p=await L.page(b,`http://localhost:${process.argv[3]}/`,{w,h,init:()=>{window.__CROK_AUFTRITT=true}});p.on('console',m=>{if(m.type()==='error'&&!/ERR_|WebSocket|Failed to load/.test(m.text()))console.log('  CONSOLE',m.text().slice(0,400))});
const r=await p.evaluate(async([dauer,samen])=>{let a=samen;const rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
window.open=()=>null;navigator.share=undefined;location.reload=()=>{};const log=[],zahl={};let now=performance.now(),id=5;const bad=(q)=>{log.push(q+' <- '+letzte.slice(-6).join(' > '))},letzte=[];
const Fr=(n)=>{for(let i=0;i<n;i++){now+=16.7;try{__crok.tick(1/60)}catch(e){bad('tick '+e.stack.slice(0,300))}try{__sitz.schritt(performance.now())}catch(e){bad('sitz '+e.stack.slice(0,300))}}};
const gl=document.getElementById('gl');const pe=(t,x,y,i)=>gl.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:i,pointerType:'touch',isPrimary:true,clientX:x,clientY:y}));
const ende=performance.now()+dauer*1000;let k=0;while(performance.now()<ende){k++;const z=rnd();
 if(z<.5){const B=[...document.querySelectorAll('button')].filter(b=>!b.disabled&&b.offsetParent!==null&&!['btnFull','appGo','linkShare','mOnline'].includes(b.id)&&(()=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e&&(b===e||b.contains(e))})());if(B.length){const b=B[rnd()*B.length|0];const n=b.id||b.className||b.textContent.slice(0,15);letzte.push(n);zahl[n]=(zahl[n]||0)+1;b.click()}}
 else if(z<.85&&!document.querySelector('.ov.open')){const S=__szene,d=__crok.G.aimDisc;if(rnd()<.6)__crok.setMode('flick');letzte.push('wisch '+__crok.G.mode);const q=d&&__crok.discPx();const x=q?q.x:innerWidth*rnd(),y=q?q.y+40:innerHeight*rnd(),i=++id;pe('pointerdown',x,y,i);const X=(rnd()-.5)*10,Y=-6-rnd()*30;for(let j=1;j<8;j++){await new Promise(r=>setTimeout(r,4));pe('pointermove',x+X*j,y+Y*j,i)}pe(rnd()<.9?'pointerup':'pointercancel',x+X*7,y+Y*7,i)}
 else letzte.push('warten');
 Fr(10+rnd()*120|0);if(rnd()<.3){try{__crok.render()}catch(e){bad('render '+e.stack.slice(0,300))}}
 const m=__crok.M(),W=__crok.world();for(const d of W.discs)if(!Number.isFinite(d.x+d.z))bad('NaN');if(__crok.ptr.id===null&&__crok.G.phase==='moving'){let n=0;while(__crok.G.phase==='moving'&&n++<40)Fr(30);if(n>=40)bad('bewegt ohne Ende')}
 await new Promise(r=>setTimeout(r,2))}
return JSON.stringify({k,log:[...new Set(log)].slice(0,8),n:Object.keys(zahl).length,zahl,ende:letzte.slice(-5),M:!!__crok.M()})},[dauer,samen+lauf*100]);
console.log(w+'x'+h,r.slice(0,2600),'PAGEERR',[...new Set(p.errs)].slice(0,5));await p.close()}
await b.close();s.close();process.exit()})()
