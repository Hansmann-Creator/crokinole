// Geteilter Bildschirm: jede Hälfte mit eigenem Blick. Prüft Schüsse von beiden Seiten, Umsehen der wartenden Person, Emotes, Umschalten
// in der Pause, Rundenende, Weiterspielen. Aufruf: node geteilt.js <Breite> <Höhe> <Bilder-Vorsatz> [dpr]. Der Vorspann stammt aus tisch.js.
const fs=require('fs'),path=require('path');
const L=new Function('require','process','__dirname',fs.readFileSync(path.join(__dirname,'tisch.js'),'utf8').split('(async()=>{const [w,h,n]')[0]+';return L')(require,process,__dirname);
(async()=>{const [w,h,n]=[+process.argv[2],+process.argv[3],process.argv[4]],{p,end}=await L.start(w,h,8400+(w%89),{dpr:+process.argv[5]||1});
let schlecht=0;const ok=(t,c,x='')=>{if(!c)schlecht++;console.log(c?'ok  ':'FEHLER',t,x)},E=(f,a)=>p.evaluate(f,a);p.setDefaultTimeout(8000);
p.on('console',m=>{if(m.type()==='error'&&!/Failed to load|WebSocket/.test(m.text()))ok('keine Fehlermeldung',false,m.text().slice(0,300))});
const shot=async(t)=>{await E(()=>bild(2));await p.waitForTimeout(300);await E(()=>{go(.02);bild(1)});await p.screenshot({path:`${n}-${t}.png`})};
await E(()=>go(1));await p.click('#mNeu'); await p.click('#mDa'); await p.click('#mTeil'); await p.click('#mLos');await E(()=>{go(1.5);bild(3)});
await p.waitForFunction(()=>{__sitz.schritt(performance.now());return __sitz.nebenDa()},null,{timeout:30000,polling:300});
ok('geteilt',await E(()=>__szene.geteilt()&&__crok.G.phase==='aim'));
// Punkt in der Hälfte der Person s, von ihr aus gesehen: rechts/vor der Bildschirmmitte
const pkt=(s,x,y)=>E(([s,x,y])=>{const a=__szene.drehung(s)*Math.PI/180;return[innerWidth/2+x*Math.cos(a)-y*Math.sin(a),innerHeight/2+x*Math.sin(a)+y*Math.cos(a)]},[s,x,y]);
const lang=Math.max(w,h)/2;
const schuss=async(v,id=7,prim=true,quer=0)=>{await E(()=>{if(__crok.G.mode!=='flick')__crok.setMode('flick')});const P=await E(([v,quer])=>{const c=__crok,d=c.discPx(),a=__szene.drehung(c.seat())*Math.PI/180+quer,ux=Math.sin(a),uy=-Math.cos(a),P=[];for(let k=-3;k<=4;k++)P.push([d.x+ux*k*v*.016,d.y+uy*k*v*.016]);return P},[v,quer]);await L.wisch(p,P,id,prim);return E(()=>{const d=__crok.world().discs.find(d=>Math.hypot(d.vx,d.vz)>1);return d?{o:d.owner,v:Math.hypot(d.vx,d.vz),q:Math.abs(d.vx/d.vz)}:null})};
// Stein liegt in der eigenen Hälfte, frei vom Zettel und mit Abstand zum Geräterand
const lage=()=>E(()=>{const d=__crok.discPx(),a=-__szene.drehung(__crok.seat())*Math.PI/180;return (d.x-innerWidth/2)*Math.sin(a)+(d.y-innerHeight/2)*Math.cos(a)});
{const y=await lage();ok('Stein in der eigenen Hälfte, Abstand zum Rand',y>0&&lang-y>95,Math.round(lang-y)+' px')}
// die wartende Person sieht sich um, die andere merkt nichts und kann dabei schießen
const vor=await E(()=>JSON.stringify([__crok.cs.sxT,__crok.cs.elT]));{const a=await pkt(1,0,lang*.5),b=await pkt(1,60,lang*.5+70);await L.wisch(p,[a,[(a[0]+b[0])/2,(a[1]+b[1])/2],b],3,true)}
await E(()=>go(.5));ok('Wartende Person sieht sich um',await E(()=>__crok.TI.ander.sx<-.1&&__crok.TI.ander.el>__crok.TI.el+.1),await E(()=>[__crok.TI.ander.sx,__crok.TI.ander.el].map(v=>v.toFixed(2)).join()));
ok('Blick am Zug unverändert, kein Schuss',vor===await E(()=>JSON.stringify([__crok.cs.sxT,__crok.cs.elT]))&&await E(()=>__crok.G.phase==='aim'));await shot('umsehen');
const halt=await pkt(1,20,lang*.5);await E((a)=>document.getElementById('gl').dispatchEvent(new PointerEvent('pointerdown',{pointerId:3,clientX:a[0],clientY:a[1],isPrimary:true,bubbles:true})),halt);
const a=await schuss(2200,9,false,.12);ok('Schuss, während die andere Person den Finger auflegt',a&&a.o===0,JSON.stringify(a));
await E(()=>{document.getElementById('gl').dispatchEvent(new PointerEvent('pointerup',{pointerId:3,bubbles:true}));go(8)});
ok('Zug gewechselt, Blick wieder normal',await E(()=>__crok.seat()===1&&__crok.TI.seite===1&&__crok.G.phase==='aim'&&Math.abs(__crok.cs.sx)<.02));
{const y=await lage();ok('auch hier in der eigenen Hälfte',y>0&&lang-y>95,Math.round(lang-y)+' px')}
const b=await schuss(2200,7,true,.12);ok('gleicher Wisch, gleicher Schuss',a&&b&&b.o===1&&Math.abs(a.v-b.v)<.5&&Math.abs(a.q-b.q)<.002,JSON.stringify(b));await E(()=>go(8));await shot('spiel');
// Umsehen der Person am Zug, dann schießen; beide Seiten
for(const s of [0,1]){ok('Zug beginnt mit Umsehen '+s,await E(()=>__crok.G.mode==='view'));const c=[await pkt(s,0,lang*.45),await pkt(s,10,lang*.45+60),await pkt(s,20,lang*.45+110)];await L.wisch(p,c,5);await E(()=>go(.8));
 ok('Umsehen am Zug '+s,await E(()=>__crok.cs.el>__crok.TI.el+.2),await E(()=>__crok.cs.el.toFixed(2)));await p.click(`.tS.s${s} .tUm`);const r=await schuss(1500);ok('Schuss danach '+s,r&&r.o===s,JSON.stringify(r));await E(()=>go(8))}
await E(()=>{__crok.TI.blick=[null,null];__szene.resetView();go(1)});
// zweimal tippen in der wartenden Hälfte: Blick zurück
{const a=await pkt(1,0,lang*.5);await L.wisch(p,[a],3);await L.wisch(p,[a],3);await E(()=>go(1));ok('Doppeltipp setzt den Blick zurück',await E(()=>Math.abs(__crok.TI.ander.el-__crok.TI.el)<.02))}
const figurDa=await E(()=>__crok.TI.fig);
// Emotes: jede Person ihre eigene Figur, in der Hälfte der anderen
for(const s of [0,1]){await p.click(`.tS.s${s} .tEmoAuf`);await E(()=>go(.1));await p.click(`.tS.s${s} .tEmo button:nth-child(${s?6:1})`)}
if(figurDa)ok('Emotes beider Figuren',await E(()=>__sitz.moods().join())==='winkt,jubelt',await E(()=>__sitz.moods().join()));else ok('Kurzes Handy: Emotes als Porträt',await p.locator('.tFig.go').count()===2);await E(()=>go(.3));await p.waitForTimeout(700);await shot('emote');
// Umschalten in der Pause, hin und zurück
await p.click('.tS.s1 .tMenu');await E(()=>go(.1));await shot('pause');await p.click('.tS.s1 .tTeil');await E(()=>go(.5));ok('Pause: ein gemeinsames Bild',await E(()=>__szene.tisch()&&!__szene.geteilt()&&__crok.cs.el>1.5));await shot('gemeinsam');
await p.click('.tS.s0 .tMenu');await E(()=>go(.1));await p.click('.tS.s0 .tTeil');await E(()=>go(.5));ok('Pause: wieder geteilt',await E(()=>__szene.geteilt()&&__crok.G.phase==='aim'));
// Wiederholung in beiden Hälften
await p.click('.tS.s0 .tMenu');await E(()=>go(.1));await p.locator('.tS.s0 .tWahl button',{hasText:'Letzter Schuss'}).click();await E(()=>go(1));ok('Wiederholung läuft',await E(()=>!!__crok.replay()));await E(()=>go(17));
// Runde zu Ende
for(let k=0;k<20&&await E(()=>__crok.M().phase==='play');k++){const r=await schuss(1300+(k*337)%900);if(!r)console.log('kein Schuss',k);await E(()=>go(7))}
await E(()=>go(3));await shot('ende');ok('Ergebnis in beiden Hälften',await p.locator('.tBlatt h3').count()===2);
await p.locator('.tS.s1 .tWahl .haupt').click();await E(()=>go(.2));await shot('wartet');ok('eine Seite allein geht nicht weiter',await E(()=>__crok.M().phase==='roundEnd')&&/^Warte auf /.test(await p.textContent('.tS.s1 .tWahl .haupt'))&&/ist bereit/.test(await p.textContent('.tS.s0 .tBlatt')));await p.locator('.tS.s0 .tWahl .haupt').click();await E(()=>go(2));ok('nächste Runde',await E(()=>__crok.M().round===2&&__crok.G.phase==='aim'&&__crok.TI.en<.01));
await schuss(1500);await E(()=>go(8));await p.reload();await p.waitForFunction(()=>window.__crok&&window.__sitz&&window.__tisch);await E(()=>{for(let i=0;i<60;i++)__crok.tick(1/60)});
await p.click('#mResume');await E(()=>{for(let i=0;i<60;i++)__crok.tick(1/60)});ok('nach dem Neuladen weiter, geteilt',await E(()=>__szene.geteilt()&&__crok.G.phase==='aim'));
await end();console.log(schlecht?schlecht+' FEHLER':'alles ok');process.exit(schlecht?1:0)})().catch(e=>{console.log(String(e).slice(0,700));process.exit(1)});
