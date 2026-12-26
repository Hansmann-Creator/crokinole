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
 const A=Object.entries(m.SPRUECHE),T=A.flatMap(q=>q[1].flat());ok('acht Figuren, sechs Anlässe, je drei',A.length===8&&A.every(([,s])=>s.length===6&&s.every(z=>z.length===3)));ok('alle verschieden',new Set(T).size===144);
 const lang=T.filter(t=>t.length>33||t.split(/[ -]/).some(w=>w.replace(/[!?.,]/g,'').length>14));ok('kurz genug',!lang.length,lang.join(' | '));
 const v=(r,f,t)=>{const i=m.vonSelbst(r,f,t,()=>0,'baer');return i<0?i:(i-m.AB)%6};ok('Computer: passend',v('jubelt','ich hole 20',0)===5&&v('jubelt','ich hole 20',1000)===-1&&v('klatscht','ich gewinne die Partie',1e6)===-1&&v('schade','du verpatzt, liegst aber weit zurück',2e6)===-1&&v('klatscht','du holst 20',3e6)===2&&v('lacht','du verpatzt teuer',4e6)===0&&v('knurrt','du punktest',5e6)===-1&&v('autsch','ich verpatze',6e6)===4);
 const eins=m.nummer('hase',2);m.gerufen('hase',eins);ok('gerufen: der nächste rückt nach',m.nummer('hase',2)===eins+6&&m.nummer('hase',1)===101&&m.nummer('katze',2)===102);m.wuerfle('hase');m.wuerfle('hase');ok('Würfel läuft im Kreis',m.nummer('hase',2)===102&&m.nummer('hase',1)===113);
 console.log(schlecht?schlecht+' FEHLER':'alles ok');process.exit(schlecht?1:0)}
const {p,c,end}=await L.start(+W,+H,8500+Math.floor(Math.random()*400),{dpr:1}),E=(f,a)=>p.evaluate(f,a);p.setDefaultTimeout(30000);const bild=(q,t)=>q.screenshot({path:`${n}-${t}.png`});await auf(p);
if(teil==='zwei'){
 const start=async(q,fig)=>{await q.addInitScript('(()=>{const module={exports:0};'+fs.readFileSync(path.join(__dirname,'fakeroom.js'),'utf8')+';module.exports()})()');await q.addInitScript((f)=>{const o=Storage.prototype.getItem;Storage.prototype.getItem=function(k){return k==='crokinole.cid'?'cid'+f:k.startsWith('crokinole.settings')?JSON.stringify({fig:f}):k.startsWith('crokinole')?null:o.call(this,k)}},fig)};
 const B=await c.newPage();B.on('pageerror',e=>ok('kein Fehler',false,e.message));await start(p,'katze');await start(B,'hase');await p.reload();await B.goto(p.url().split('#')[0]);
 for(const q of[p,B]){await q.waitForFunction(()=>window.__crok&&window.__sitz&&window.__tisch,null,{timeout:60000});await auf(q);await lade(q,'katze','hase');await q.evaluate(()=>{document.getElementById('mOnline').click();document.getElementById('mLos').click()})}
 const runde=async(k)=>{for(let i=0;i<k;i++)for(const q of[p,B])await q.evaluate(()=>{__crok.net.process();spiel(200)})};await p.waitForTimeout(400);await runde(6);
 ok('verbunden',await E(()=>__crok.M()&&__crok.M().mode==='online'));
 await tippe(p,4);await p.waitForTimeout(250);await B.evaluate(()=>spiel(500));await E(()=>spiel(500));
 ok('drüben spricht die Katze',await blase(B,'rufDrueben')==='Das war so geplant. Geh weg.',await blase(B,'rufDrueben'));ok('eigene Blase',await blase(p,'rufMeine')==='Das war so geplant. Geh weg.');ok('drüben keine eigene',await blase(B,'rufMeine')===null);
 ok('Figur drüben bewegt sich dazu',await B.evaluate(()=>__sitz.aktuell().mood)==='knurrt');await bild(p,'zwei-ich');await bild(B,'zwei-er');
 await B.evaluate(()=>spiel(3400));ok('verschwindet von selbst',await blase(B,'rufDrueben')===null);
 await tippe(B,1);await p.waitForTimeout(250);await E(()=>spiel(500));ok('andere Richtung',await blase(p,'rufDrueben')==='Ich bin ganz leise … BUH!',await blase(p,'rufDrueben'));
 await E(()=>spiel(3400));await tippe(p,0);await tippe(p,1);ok('Pause zwischen zwei Rufen',await blase(p,'rufMeine')==='Wie peinlich. Für dich.');
 await B.evaluate(()=>spiel(3400));await E(()=>{__crok.net.set({emo:[99,777]},true)});await p.waitForTimeout(200);await B.evaluate(()=>spiel(200));ok('unbekannte Nummer wird überhört',await blase(B,'rufDrueben')===null);
 const alle=['frida','oskar','santa','fuchs','baer','hase','katze','rentier'];await lade(p,...alle);      // jede Figur einmal gegenüber, mit ihrem Spruch
 for(const w of alle){await B.evaluate((w)=>__crok.net.set({fig:w},true),w);await p.waitForTimeout(80);const r=await E((w)=>{__crok.net.process();spiel(200);const wer=__sitz.werDrueben(),k=__sitz.kopfBild(),aus=[];for(let i=100;i<118;i++){__R.ruftDrueben(__R.spruch(wer,i));spiel(40);const e=document.getElementById('rufDrueben');e.style.transition='none';const a=e.getBoundingClientRect();e.style.transition='';if(a.left<k.r-(k.r-k.l)*.1||a.right>innerWidth||a.bottom>k.unten||a.top<__szene.view.oben)aus.push(i)}return{wer,aus,sitzt:__sitz.scheitel()}},w);ok('gegenüber '+w,r.wer===w&&!r.aus.length,JSON.stringify(r))}
}else if(teil==='wechsel'){
 await lade(p,'frida','oskar');await E(()=>{__szene.settings.fig='frida';__crok.startLocal();spiel(800)});if(await E(()=>document.getElementById('pass').classList.contains('open')))await p.click('#passGo');await E(()=>spiel(600));
 await tippe(p,2);await E(()=>spiel(400));ok('eigene Blase',await blase(p,'rufMeine')==='Boah, zeig mir den Trick!');ok('gegenüber noch still',await blase(p,'rufDrueben')===null);
 await E(()=>{const d=__crok.G.aimDisc;__crok.launch(d,0,-90)});for(let i=0;i<40&&!await E(()=>document.getElementById('pass').classList.contains('open'));i++)await E(()=>spiel(400));
 ok('Weitergeben',await E(()=>document.getElementById('pass').classList.contains('open')));await E(()=>{document.getElementById('passGo').click();spiel(1300)});ok('nach dem Weitergeben ruft Frida',await blase(p,'rufDrueben')==='Boah, zeig mir den Trick!',await blase(p,'rufDrueben'));await bild(p,'wechsel');
 await E(()=>{document.getElementById('btnEmo').click();spiel(80)});ok('jetzt Hannes’ Sprüche zur Wahl',await E(()=>document.querySelector('#emoBar .wort span').textContent)==='Ich hab Bäume, die zielen besser.');
}else if(teil==='tisch'||teil==='geteilt'){
 await lade(p,'frida','oskar');await E(()=>{__szene.settings.fig='frida';spiel(400)});await p.click('#mNeu');await p.click('#mDa');await p.click(teil==='tisch'?'#mTisch':'#mTeil');await p.click('#mLos');await E(()=>spiel(1500));
 for(const s of[0,1]){await p.click(`.tS.s${s} .tEmoAuf`);await E(()=>spiel(200));if(!s)await bild(p,teil+'-gesichter');await p.click(`.tS.s${s} .tUmE`);await E(()=>spiel(200));await p.waitForTimeout(100);await bild(p,teil+'-leiste'+s);await p.locator(`.tS.s${s} .tEmo .wort`).nth(1).click();await E(()=>spiel(700));
  const t=await E((s)=>[...document.querySelectorAll('.tSagt')].map(e=>e.classList.contains('ruft')&&e.classList.contains('an')?e.textContent:'').join('|'),s);ok('Spruch steht nur bei der anderen Person',t===(s?'Zitterst du oder ist das Wind?|':'|Na, kribbelt’s im Finger?'),t);await p.waitForTimeout(300);await bild(p,teil+s);await E(()=>spiel(200))}
 await p.waitForTimeout(3100);ok('Zettel wieder frei',await p.locator('.tSagt.an').count()===0);
}else{
 const alle=['frida','oskar','santa','fuchs','baer','hase','katze','rentier'];await lade(p,...alle);await E(()=>{__szene.settings.fig='baer';__crok.startKi();spiel(4000)});
 for(const w of alle){const r=await E((w)=>{const S=__szene;S.settings.fig={frida:'oskar',oskar:'frida',santa:'baer',rentier:'santa'}[w]||w;spiel(120);const wer=__sitz.werDrueben(),aus=[];
   for(let i=0;i<18;i++){__R.ruftDrueben(__R.spruch(w,100+i));__R.rufeSelbst(__R.spruch(w,100+i));spiel(80);const B=(id)=>{const e=document.getElementById(id);e.style.transition='none';const q=e.getBoundingClientRect();e.style.transition='';return q},a=B('rufDrueben'),m=B('rufMeine'),k=__sitz.kopfBild(),x=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
    if(a.left<0||a.right>innerWidth||m.left<0||m.right>innerWidth)aus.push('Rand '+i);if(k&&x(a,{left:k.l+(k.r-k.l)*.15,right:k.r-(k.r-k.l)*.15,top:0,bottom:k.unten}))aus.push('Kopf '+i);for(const id of['btnEmo','glocke','zPin'])if(x(a,B(id)))aus.push(id+' '+i);if(x(m,B('modeBtn')))aus.push('modeBtn '+i);const lo=__crok.toScreen(0,0,-13);if(a.bottom>lo.y)aus.push('Brettmitte '+i);const e=document.getElementById('rufDrueben');if(e.scrollWidth>e.clientWidth+1)aus.push('Text '+i)}
   return{wer,aus}},w);ok(w+' (gegenüber '+r.wer+')',!r.aus.length,r.aus.join(', '))}
 await E(()=>{__sitz.eigen.ende();spiel(3000);document.getElementById('btnEmo').click();if(!document.getElementById('emoBar').classList.contains('worte'))document.getElementById('emoUm').click()});await bild(p,'leiste'+W);{const q=await E(()=>{const r=document.getElementById('emoBar').getBoundingClientRect();return[r.left,r.top,r.right,r.bottom,innerWidth,innerHeight]});ok('Leiste passt ins Bild',q[0]>=0&&q[1]>=0&&q[2]<=q[4]&&q[3]<=q[5],q.map(Math.round).join())}await E(()=>document.getElementById('btnEmo').click());await tippe(p,3);await E(()=>{__sitz.emo(107);__R.ruftDrueben(__R.spruch(__sitz.werDrueben(),107));spiel(500)});await p.waitForTimeout(350);await bild(p,'lage'+W);
}
await end();console.log(schlecht?schlecht+' FEHLER':'alles ok');process.exit(schlecht?1:0)})().catch(e=>{console.log(teil,'ABBRUCH',String(e).slice(0,700));process.exit(1)});
