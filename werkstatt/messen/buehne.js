const L=require('./lib.js');(async()=>{const s=await L.serve(process.argv[2],+process.argv[3]),b=await L.launch(),out=process.argv[4],nur=(process.argv[5]||'').split(',').filter(Boolean);
const F={hoch:[390,844,'startLocal',[]],quer:[844,390,'startKi',[]],flach:[390,844,'startLocal',[true]],geteilt:[844,390,'startLocal',[true,true]],tablet:[820,1180,'startKi',[]],klein:[360,600,'startKi',[]]};
await Promise.all(Object.entries(F).filter(([n])=>!nur.length||nur.includes(n)).map(async([n,[w,h,f,a]])=>{const t0=Date.now();const p=await L.page(b,`http://localhost:${process.argv[3]}/`,{w,h,init:()=>{window.__CROK_AUFTRITT=true}});
p.on('console',m=>{if(m.type()==='error'&&!/ERR_|WebSocket|Failed to load/.test(m.text()))console.log(n,'CONSOLE',m.text().slice(0,300))});
await p.evaluate(()=>{window.lauf=(s)=>{for(let i=0;i<s*30;i++){__sitz.schritt(performance.now());__crok.tick(1/30)}};window.__crok.settings.name='Thomas'});
await p.evaluate(([f,a])=>{__crok[f](...a)},[f,a]);
const da=async()=>{for(let i=0;i<60;i++){if(await p.evaluate(()=>{__sitz.schritt(performance.now());__crok.tick(1/60);return document.getElementById('app').classList.contains('aufDerBuehne')}))return true;await p.waitForTimeout(200)}return false};
console.log(n,'vs',await da());for(let i=0;i<8;i++){await p.evaluate(()=>{lauf(.16);__crok.render()});await p.waitForTimeout(120)};await p.screenshot({path:`${out}/${n}-vs.png`});
console.log(n,'vs endet',await p.evaluate(()=>{lauf(2.5);return [__auftritt.laeuft(),__crok.G.phase]}));
await p.evaluate(()=>{const m=__crok.M();m.round=4;m.pts=[6,2];m.left=[0,0];m.tw=[3,1];__crok.G.aimDisc=null;__crok.G.phase='x';__crok.finishRound();__crok.showRound()});
console.log(n,'sieg',await da());for(let i=0;i<8;i++){await p.evaluate(()=>{lauf(.16);__crok.render()});await p.waitForTimeout(120)};await p.screenshot({path:`${out}/${n}-sieg.png`});
await p.evaluate(()=>{lauf(4);});console.log(n,'nach 5,3 s',await p.evaluate(()=>[__auftritt.laeuft(),__crok.M().phase]));
if(!a.length){await p.evaluate(()=>{roundMehr.click();lauf(1);__crok.render()});await p.screenshot({path:`${out}/${n}-brett.png`});await p.evaluate(()=>{roundGo.click();lauf(1)})}else await p.evaluate(()=>{__crok.nextRound();lauf(1)});
console.log(n,'neue Partie',await p.evaluate(()=>[__auftritt.laeuft(),__crok.M().phase,__crok.M().nr]),'Fehler',p.errs.length,((Date.now()-t0)/1000|0)+'s')}));await b.close();s.close();process.exit()})()
