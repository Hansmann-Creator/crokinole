// Macht die Bilder ui/stein0..9.webp aus den echten Steinen: im Spiel mit __CROK_TEST in der Konsole ausführen, gibt Daten-URLs zurück
// (300 px, zuerst ohne, dann mit Ring). Danach auf 20..280 zuschneiden, auf 120 px verkleinern, als WebP mit Güte 86 speichern.
(async()=>{const S=__szene,{THREE,renderer,discGeo,STEINE,steinMat}=S,N=300;
const old=renderer.getSize(new THREE.Vector2()),pr=renderer.getPixelRatio(),tm=renderer.toneMapping,cs=renderer.outputColorSpace;
renderer.setPixelRatio(1);renderer.setSize(N,N,false);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setRenderTarget(null);
const sc=new THREE.Scene();{const e=new THREE.Scene(),w=new THREE.Mesh(new THREE.SphereGeometry(30,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=p.y*.5+.5;vec3 c=mix(vec3(.10,.07,.05),vec3(.75,.68,.60),smoothstep(.3,1.,h));c+=vec3(2.2,2.,1.7)*smoothstep(.93,.98,dot(p,normalize(vec3(-.5,.7,-.5))));gl_FragColor=vec4(c,1.);}'}));e.add(w);const pm=new THREE.PMREMGenerator(renderer);sc.environment=pm.fromScene(e,0,1,100).texture;sc.environmentIntensity=.5;}
const l=new THREE.DirectionalLight('#fff0dc',3.2);l.position.set(-6,14,3);sc.add(l,new THREE.AmbientLight('#ffe9d0',.35));
const c=new THREE.PerspectiveCamera(20,1,1,60);const R=S.C.R_DISC;c.position.set(0,R*5.6,R*4.6);c.lookAt(0,-.05,0);
const m=new THREE.Mesh(discGeo,null);sc.add(m);const out=[];
const px=(bg)=>{sc.background=new THREE.Color(bg);renderer.render(sc,c);const k=document.createElement('canvas');k.width=k.height=N;const x=k.getContext('2d',{willReadFrequently:true});x.drawImage(renderer.domElement,0,0);return x.getImageData(0,0,N,N)};
const RG=(i)=>STEINE[i].nah===2?'#4c9bff':'#f6f2ea';
for(let r=0;r<2;r++)for(let i=0;i<STEINE.length;i++){m.material=steinMat(i,r?RG(i):null);const a=px(0),b=px(0xffffff),d=a.data,e=b.data;
for(let q=0;q<d.length;q+=4){const al=1-Math.max(0,Math.min(e[q]-d[q],e[q+1]-d[q+1],e[q+2]-d[q+2]))/255;for(let j=0;j<3;j++)d[q+j]=al>0?Math.min(255,d[q+j]/al):0;d[q+3]=al*255}
const k=document.createElement('canvas');k.width=k.height=N;k.getContext('2d').putImageData(a,0,0);out.push(k.toDataURL())}
return out})()
