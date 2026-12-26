// Macht die Bilder ui/brett0..n.webp aus den echten Brettern: im Spiel mit __CROK_TEST in der Konsole ausführen, gibt Daten-URLs zurück
// (528 px, von oben, freigestellt). Danach auf 176 px verkleinern und als WebP mit Güte 86 speichern.
(()=>{const S=__szene,{THREE,renderer,scene}=S,N=528,out=[];
const R=S.R_OUT,c=new THREE.OrthographicCamera(-R,R,R,-R,1,200);c.up.set(0,0,-1);c.position.set(0,100,0);c.lookAt(0,0,0);
const weg=[S.stube.immer,S.stube.fest,S.stube.raum,S.stube.raumFest,S.stube.amTisch].map(o=>[o,o.visible]);
renderer.setPixelRatio(1);renderer.setSize(N,N,false);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.outputColorSpace=THREE.SRGBColorSpace;
for(let i=0;i<S.BRETTER.length;i++){S.legeBrett(i);for(const[o]of weg)o.visible=false;scene.background=new THREE.Color(0);renderer.setRenderTarget(null);renderer.shadowMap.needsUpdate=true;renderer.render(scene,c);
const k=document.createElement('canvas');k.width=k.height=N;const x=k.getContext('2d');x.beginPath();x.arc(N/2,N/2,N/2-1.5,0,7);x.clip();x.drawImage(renderer.domElement,0,0);out.push(k.toDataURL())}
return out})()
