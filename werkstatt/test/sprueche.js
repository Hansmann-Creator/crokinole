// Sprüche in Sprechblasen. Aufruf: node sprueche.js <teil> <Bilder-Vorsatz>, teil: texte | zwei | wechsel | tisch | geteilt | lage <Breite> <Höhe>
// zwei: zwei Seiten in einem Browser (fakeroom.js). lage: Blase überdeckt bei allen acht Figuren weder Kopf noch Knöpfe noch Brettmitte. Vorspann aus tisch.js.
const fs=require('fs'),path=require('path');
const L=new Function('require','process','__dirname',fs.readFileSync(path.join(__dirname,'tisch.js'),'utf8').split('(async()=>{const [w,h,n]')[0]+';return L')(require,process,__dirname);
const [,,teil,n='/tmp/ruf',W=390,H=844]=process.argv;let schlecht=0;const ok=(t,c,x='')=>{if(!c)schlecht++;console.log(c?'ok  ':'FEHLER',teil,t,x)};
// Uhr von Hand: ms weiter, in Schritten, am Ende ein Bild
const uhr=()=>{const o=performance.now.bind(performance);window.__plus=0;let fest=null;performance.now=()=>(fest??o())+window.__plus;window.spiel=(ms)=>{fest=fest??o();for(let k=0;k<ms;k+=40){window.__plus+=40;__crok.tick(.04);__sitz.schritt(performance.now());__R.takt()}__crok.render();if(__szene.tisch())__tisch.takt()}};
const auf=(p)=>p.evaluate(async(u)=>{window.__R=await import('./sprueche.js');(0,eval)('('+u+')()')},uhr.toString());
const blase=(p,id)=>p.evaluate((id)=>{const e=document.getElementById(id);return e&&!e.hidden&&e.classList.contains('an')?e.textContent:null},id);
const tippe=(p,i)=>p.evaluate((i)=>{document.getElementById('btnEmo').click();if(!document.getElementById('emoBar').classList.contains('worte'))document.getElementById('emoUm').click();document.querySelectorAll('#emoBar .wort')[i].click()},i);
const lade=(p,...w)=>p.evaluate((w)=>import('./figuren.js').then((m)=>Promise.all(w.map(m.lade))).then(()=>0),w);
(async()=>{
if(teil==='texte'){const m=await import('file://'+path.resolve(__dirname,'../../sprueche.js')).catch(()=>null)||await import('data:text/javascript,'+encodeURIComponent(fs.readFileSync(path.resolve(__dirname,'../../sprueche.js'),'utf8')));
 const A=Object.entries(m.SPRUECHE);ok('acht Figuren mit je sechs',A.length===8&&A.every(([,s])=>s.length===6));ok('alle verschieden',new Set(A.flatMap(q=>q[1])).size===48);
 ok('kurz genug',A.every(([,s])=>s.every(t=>t.length<=20&&t.split(' ').every(w=>w.length<=16))),A.flatMap(q=>q[1]).filter(t=>t.length>20).join());
 ok('Computer: passend',m.vonSelbst('jubelt','ich hole 20',0,()=>0)===11&&m.vonSelbst('jubelt','x',1000,()=>0)===-1&&m.vonSelbst('klatscht','ich gewinne die Partie',1e6,()=>0)===-1&&m.vonSelbst('schade','du verpatzt, liegst aber weit zurück',2e6,()=>0)===-1&&m.vonSelbst('klatscht','du holst 20',3e6,()=>0)===7);
 console.log(schlecht?schlecht+' FEHLER':'alles ok');process.exit(schlecht?1:0)}
const {p,c,end}=await L.start(+W,+H,8500+Math.floor(Math.random()*400),{dpr:1}),E=(f,a)=>p.evaluate(f,a);p.setDefaultTimeout(30000);const bild=(q,t)=>q.screenshot({path:`${n}-${t}.png`});await auf(p);
if(teil==='zwei'){
 const start=async(q,fig)=>{await q.addInitScript('(()=>{const module={exports:0};'+fs.readFileSync(path.join(__dirname,'fakeroom.js'),'utf8')+';module.exports()})()');await q.addInitScript((f)=>{const o=Storage.prototype.getItem;Storage.prototype.getItem=function(k){return k==='crokinole.cid'?'cid'+f:k.startsWith('crokinole.settings')?JSON.stringify({fig:f}):k.startsWith('crokinole')?null:o.call(this,k)}},fig)};
 const B=await c.newPage();B.on('pageerror',e=>ok('kein Fehler',false,e.message));await start(p,'katze');await start(B,'hase');await p.reload();await B.goto(p.url().split('#')[0]);
 for(const q of[p,B]){await q.waitForFunction(()=>window.__crok&&window.__sitz&&window.__tisch,null,{timeout:60000});await auf(q);await lade(q,'katze','hase');await q.evaluate(()=>{document.getElementById('mOnline').click();document.getElementById('mLos').click()})}
 const runde=async(k)=>{for(let i=0;i<k;i++)for(const q of[p,B])await q.evaluate(()=>{__crok.net.process();spiel(200)})};await p.waitForTimeout(400);await runde(6);
 ok('verbunden',await E(()=>__crok.M()&&__crok.M().mode==='online'));
 await tippe(p,4);await p.waitForTimeout(250);await B.evaluate(()=>spiel(500));await E(()=>spiel(500));
 ok('drüben spricht die Katze',await blase(B,'rufDrueben')==='Fauch!',await blase(B,'rufDrueben'));ok('eigene Blase',await blase(p,'rufMeine')==='Fauch!');ok('drüben keine eigene',await blase(B,'rufMeine')===null);
 ok('Figur drüben bewegt sich dazu',await B.evaluate(()=>__sitz.aktuell().mood)==='knurrt');await bild(p,'zwei-ich');await bild(B,'zwei-er');
 await B.evaluate(()=>spiel(3400));ok('verschwindet von selbst',await blase(B,'rufDrueben')===null);
 await tippe(B,1);await p.waitForTimeout(250);await E(()=>spiel(500));ok('andere Richtung',await blase(p,'rufDrueben')==='Möhrenstark!',await blase(p,'rufDrueben'));
 await E(()=>spiel(3400));await tippe(p,0);await tippe(p,1);ok('Pause zwischen zwei Rufen',await blase(p,'rufMeine')==='Miau.');
 await B.evaluate(()=>spiel(3400));await E(()=>{__crok.net.set({emo:[99,777]},true)});await p.waitForTimeout(200);await B.evaluate(()=>spiel(200));ok('unbekannte Nummer wird überhört',await blase(B,'rufDrueben')===null);
 const alle=['frida','oskar','santa','fuchs','baer','hase','katze','rentier'];await lade(p,...alle);      // jede Figur einmal gegenüber, mit ihrem Spruch
 for(const w of alle){await B.evaluate((w)=>__crok.net.set({fig:w},true),w);await p.waitForTimeout(80);const r=await E((w)=>{__crok.net.process();spiel(200);const wer=__sitz.werDrueben(),k=__sitz.kopfBild(),aus=[];for(let i=6;i<12;i++){__R.ruftDrueben(__R.spruch(wer,i));spiel(40);const e=document.getElementById('rufDrueben');e.style.transition='none';const a=e.getBoundingClientRect();e.style.transition='';if(a.left<k.r-(k.r-k.l)*.1||a.right>innerWidth||a.bottom>k.unten||a.top<__szene.view.oben)aus.push(i)}return{wer,aus,sitzt:__sitz.scheitel()}},w);ok('gegenüber '+w,r.wer===w&&!r.aus.length,JSON.stringify(r))}
}else if(teil==='wechsel'){
 await lade(p,'frida','oskar');await E(()=>{__szene.settings.fig='frida';__crok.startLocal();spiel(800)});if(await E(()=>document.getElementById('pass').classList.contains('open')))await p.click('#passGo');await E(()=>spiel(600));
 await tippe(p,2);await E(()=>spiel(400));ok('eigene Blase',await blase(p,'rufMeine')==='Trau dich!');ok('gegenüber noch still',await blase(p,'rufDrueben')===null);
 await E(()=>{const d=__crok.G.aimDisc;__crok.launch(d,0,-90)});for(let i=0;i<40&&!await E(()=>document.getElementById('pass').classList.contains('open'));i++)await E(()=>spiel(400));
 ok('Weitergeben',await E(()=>document.getElementById('pass').classList.contains('open')));await E(()=>{document.getElementById('passGo').click();spiel(1300)});ok('nach dem Weitergeben ruft Frida',await blase(p,'rufDrueben')==='Trau dich!',await blase(p,'rufDrueben'));await bild(p,'wechsel');
 await E(()=>{document.getElementById('btnEmo').click();spiel(80)});ok('jetzt Hannes’ Sprüche zur Wahl',await E(()=>document.querySelector('#emoBar .wort').textContent)==='Ran ans Holz!');
}else if(teil==='tisch'||teil==='geteilt'){
 await lade(p,'frida','oskar');await E(()=>{__szene.settings.fig='frida';spiel(400)});await p.click('#mNeu');await p.click('#mDa');await p.click(teil==='tisch'?'#mTisch':'#mTeil');await p.click('#mLos');await E(()=>spiel(1500));
 for(const s of[0,1]){await p.click(`.tS.s${s} .tEmoAuf`);await E(()=>spiel(200));if(!s)await bild(p,teil+'-gesichter');await p.click(`.tS.s${s} .tUmE`);await E(()=>spiel(200));await p.waitForTimeout(100);await bild(p,teil+'-leiste'+s);await p.locator(`.tS.s${s} .tEmo .wort`).nth(1).click();await E(()=>spiel(700));
  const t=await E((s)=>[...document.querySelectorAll('.tSagt')].map(e=>e.classList.contains('ruft')&&e.classList.contains('an')?e.textContent:'').join('|'),s);ok('Spruch steht nur bei der anderen Person',t===(s?'Saubere Arbeit!|':'|Stark gespielt!'),t);await p.waitForTimeout(300);await bild(p,teil+s);await E(()=>spiel(200))}
 await p.waitForTimeout(3100);ok('Zettel wieder frei',await p.locator('.tSagt.an').count()===0);
}else{
 const alle=['frida','oskar','santa','fuchs','baer','hase','katze','rentier'];await lade(p,...alle);await E(()=>{__szene.settings.fig='baer';__crok.startKi();spiel(4000)});
 for(const w of alle){const r=await E((w)=>{const S=__szene;S.settings.fig={frida:'oskar',oskar:'frida',santa:'baer',rentier:'santa'}[w]||w;spiel(120);const wer=__sitz.werDrueben(),aus=[];
   for(let i=0;i<6;i++){__R.ruftDrueben(__R.spruch(w,6+i));__R.rufeSelbst(__R.spruch(w,6+i));spiel(80);const B=(id)=>{const e=document.getElementById(id);e.style.transition='none';const q=e.getBoundingClientRect();e.style.transition='';return q},a=B('rufDrueben'),m=B('rufMeine'),k=__sitz.kopfBild(),x=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
    if(a.left<0||a.right>innerWidth||m.left<0||m.right>innerWidth)aus.push('Rand '+i);if(k&&x(a,{left:k.l+(k.r-k.l)*.15,right:k.r-(k.r-k.l)*.15,top:0,bottom:k.unten}))aus.push('Kopf '+i);for(const id of['btnEmo','glocke','zPin'])if(x(a,B(id)))aus.push(id+' '+i);if(x(m,B('modeBtn')))aus.push('modeBtn '+i);const lo=__crok.toScreen(0,0,-13);if(a.bottom>lo.y)aus.push('Brettmitte '+i);const e=document.getElementById('rufDrueben');if(e.scrollWidth>e.clientWidth+1)aus.push('Text '+i)}
   return{wer,aus}},w);ok(w+' (gegenüber '+r.wer+')',!r.aus.length,r.aus.join(', '))}
 await E(()=>{__sitz.eigen.ende();spiel(3000)});await tippe(p,3);await E(()=>{__sitz.emo(9);__R.ruftDrueben(__R.spruch(__sitz.werDrueben(),9));spiel(500)});await p.waitForTimeout(350);await bild(p,'lage'+W);
}
await end();console.log(schlecht?schlecht+' FEHLER':'alles ok');process.exit(schlecht?1:0)})().catch(e=>{console.log(teil,'ABBRUCH',String(e).slice(0,700));process.exit(1)});
