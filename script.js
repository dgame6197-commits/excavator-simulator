(()=>{
'use strict';
const T=THREE,$=q=>document.querySelector(q),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const HP=matchMedia('(pointer:coarse)').matches,R=new T.WebGLRenderer({antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,HP?1.5:2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.25;
document.body.prepend(R.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x9fc9e8);scene.fog=new T.Fog(0x9fc9e8,45,110);
const camera=new T.PerspectiveCamera(55,1,.1,300);
const resize=()=>{R.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};
addEventListener('resize',resize);resize();
scene.add(new T.HemisphereLight(0xdcefff,0x6b4a2b,.7));
const sun=new T.DirectionalLight(0xfff0d0,.95);sun.castShadow=true;sun.shadow.mapSize.setScalar(HP?1024:2048);sun.shadow.bias=-.0008;
Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,far:80});scene.add(sun,sun.target);

function tex(base,n,rep){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,256,256);
for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.14)':'rgba(255,255,255,.14)';const s=1+Math.random()*3;g.fillRect(Math.random()*256,Math.random()*256,s,s)}
const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);return t}
const std=(color,m=.2,r=.7,map)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r,map:map||null});
const paint=std(0xf2b705,.35,.45,tex('#fff',500,1)),steel=std(0x555a5e,.8,.4,tex('#ddd',900,1)),dark=std(0x222426,.5,.6),
chrome=std(0xdddddd,1,.2),glass=new T.MeshStandardMaterial({color:0x6fb7d6,transparent:true,opacity:.4,metalness:.6,roughness:.1}),
lamp=new T.MeshStandardMaterial({color:0xffffee,emissive:0xffeeaa}),dirt=std(0x7a5030,0,1),rock=std(0x8a857d,0,1);
function mesh(g,m,p,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const box=(w,h,d,m,p,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z);
const cyl=(r,l,m,p,x,y,z)=>mesh(new T.CylinderGeometry(r,r,l,14),m,p,x,y,z);
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};

/* Tanah: peta ketinggian yang benar-benar diubah */
const SIZE=60,N=120,CELL=SIZE/N,DEEP=-4,BED=-2.4;
const geo=new T.PlaneGeometry(SIZE,SIZE,N,N);geo.rotateX(-Math.PI/2);
const pos=geo.attributes.position,col=new Float32Array(pos.count*3);geo.setAttribute('color',new T.BufferAttribute(col,3));
const river=x=>x>8&&x<18,paddy=(x,z)=>x>-27&&x<-9&&Math.abs(z)<24,clean=(x,z)=>x>8.5&&x<17.5&&Math.abs(z)<10;
const wet=new Uint8Array(pos.count);let muddy=false,drip=0;
function paintV(i){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
const c=wet[i]?[.17,.12,.07]:river(x)?(y>BED+.1?[.24,.19,.11]:[.72,.62,.42]):paddy(x,z)&&y<0?[.33,.27,.14]:[.52,.38,.2];
const k=y<0?Math.max(.65,1+y*.1):1+Math.min(y,2)*.1;col.set([c[0]*k,c[1]*k,c[2]*k],i*3)}
for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);let h=0;
if(river(x))h=-1.3+.3*Math.sin(x*1.7)*Math.sin(z*.9);
else if(paddy(x,z))h=(Math.abs(z)%8<.6||(x+27)%6<.6)?.3:-.2;
pos.setY(i,h);paintV(i)}
geo.computeVertexNormals();
const ground=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,map:tex('#e8e0d8',5000,14),bumpMap:tex('#888',4000,20),bumpScale:.08,roughness:1}));
ground.receiveShadow=true;ground.frustumCulled=false;scene.add(ground);
let dirty=false;
function each(x,z,r,fn){const g=v=>clamp(Math.round((v+SIZE/2)/CELL),0,N),r2=Math.ceil(r/CELL),cx=g(x),cz=g(z);
for(let j=Math.max(0,cz-r2);j<=Math.min(N,cz+r2);j++)for(let i=Math.max(0,cx-r2);i<=Math.min(N,cx+r2);i++){
const n=j*(N+1)+i,d=Math.hypot(pos.getX(n)-x,pos.getZ(n)-z);if(d<r)fn(n,d)}}
function heightAt(x,z){const u=clamp((x+SIZE/2)/CELL,0,N-.001),v=clamp((z+SIZE/2)/CELL,0,N-.001),i=u|0,j=v|0,a=u-i,b=v-j,h=(p,q)=>pos.getY(q*(N+1)+p);
return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b}
function setH(n,h){pos.setY(n,h);paintV(n);dirty=true}

{const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,256);l.addColorStop(0,'#3f7fc4');l.addColorStop(.7,'#cfe6f5');g.fillStyle=l;g.fillRect(0,0,4,256);scene.background=new T.CanvasTexture(c)}
/* Excavator */
const ex=group(scene);ex.rotation.order='YXZ';
const links=[],wheels=[];
for(const s of [-1,1]){const z=s*1.2;box(3.2,.35,.35,dark,ex,0,.48,z);
for(const x of [-1.6,-.55,.55,1.6]){const w=cyl(Math.abs(x)>1?.38:.24,.45,steel,ex,x,.48,z);w.rotation.x=Math.PI/2;box(.08,Math.abs(x)>1?.6:.36,.48,chrome,w,0,0,0).rotation.x=Math.PI/2;wheels.push({w,s})}
for(let i=0;i<34;i++){const l=box(.29,.11,.72,steel,ex,0,0,z);box(.07,.07,.72,dark,l,0,.08,0);links.push({l,s,i})}}
const LEN=6.4+Math.PI*.96,phase={'-1':0,1:0};
function tracks(){for(const {l,s,i} of links){let d=((i/34*LEN+phase[s])%LEN+LEN)%LEN,x,y,a=0;const arc=Math.PI*.48;
if(d<3.2){x=-1.6+d;y=.96;}else if((d-=3.2)<arc){const t=d/.48;x=1.6+.48*Math.sin(t);y=.48+.48*Math.cos(t);a=-t}
else if((d-=arc)<3.2){x=1.6-d;y=0;a=Math.PI}else{const t=(d-3.2)/.48;x=-1.6-.48*Math.sin(t);y=.48-.48*Math.cos(t);a=Math.PI-t}
l.position.x=x;l.position.y=y+.04;l.rotation.z=a}}
box(2,.4,1.7,dark,ex,0,.75,0);cyl(.85,.25,steel,ex,0,1.08,0);
const turret=group(ex,0,1.2,0);
box(3.3,.55,2.4,paint,turret,-.3,.3,0);box(1.1,1,2.45,paint,turret,-1.75,.95,0);box(1.4,.75,.9,paint,turret,-.4,.95,.7);
for(let i=0;i<5;i++)box(.07,.55,.05,dark,turret,-2+i*.15,1,1.25);
box(.45,.08,2.2,dark,turret,-2.1,1.5,0);cyl(.1,.8,dark,turret,-1.5,1.8,.7);
box(1.6,.25,1,paint,turret,.45,.7,-.7);box(1.6,.14,1.05,paint,turret,.45,2.3,-.7);
for(const x of [-.32,.4,1.22])for(const z of [-1.18,-.22])box(.08,1.5,.08,dark,turret,x,1.55,z);
for(const z of [-1.19,-.21])box(1.52,1.4,.03,glass,turret,.45,1.55,z);
for(const x of [-.33,1.23])box(.03,1.4,.94,glass,turret,x,1.55,-.7);
const man=group(turret);box(.4,.5,.45,dark,man,.15,1.05,-.7);cyl(.14,.45,std(0xff7a00),man,.2,1.6,-.7);mesh(new T.SphereGeometry(.14),std(0x8a5a3c),man,.2,1.97,-.7);
cyl(.09,.14,std(0xff8800),turret,.1,2.45,-.7);
for(const z of [-1,-.4,.95])box(.1,.16,.22,lamp,turret,1.35,z>0?.45:2.25,z);
const black=std(0x141414,.1,.85),red=std(0xc62a1e,.2,.4);
const levers=[-1.02,-.38].map(z=>{box(.75,.3,.2,black,turret,.45,1.05,z);const g=group(turret,.72,1.22,z);
[.09,.07,.052].forEach((r,i)=>cyl(r,.035,black,g,0,.015+i*.032,0));cyl(.018,.2,chrome,g,0,.18,0);
cyl(.038,.17,black,g,.012,.34,0).rotation.z=-.15;mesh(new T.SphereGeometry(.052,12,9),black,g,.028,.43,0).scale.set(1.15,.8,1);
for(const [d,m] of [[-.022,red],[.022,paint]])mesh(new T.SphereGeometry(.012,8,6),m,g,.02,.473,d);return g});
const pedals=[-.8,-.6].map(z=>{const g=group(turret,1.05,.85,z);cyl(.014,.55,chrome,g,0,.27,0);box(.05,.09,.07,black,g,0,.57,0);box(.2,.03,.13,steel,g,-.05,.04,0);return g});
box(.06,.22,.3,black,turret,1.15,1.45,-.3);box(.01,.17,.24,new T.MeshBasicMaterial({color:0x2a8fbf}),turret,1.115,1.45,-.3);
function beam(p,len,h,w){const m=box(len,h,w,paint,p,len/2,0,0),[,e]=[0,len].map(x=>{const c=cyl(h*.55,w+.14,steel,p,x,0,0);c.rotation.x=Math.PI/2;return c});return L=>{m.scale.x=L/len;m.position.x=L/2;e.position.x=L}}
const boom=group(turret,.8,.55,.4);const setBoom=beam(boom,4.2,.42,.38);
const stick=group(boom,4.2,0,0);const setStick=beam(stick,3.2,.3,.3);
const bucket=group(stick,3.2,0,0);
function profile(pts,depth,z){const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),steel,bucket,0,0,z)}
const out=[[0,0],[0,.55],[.4,.82],[1.2,.05]];
profile([...out,[1.08,0],[.4,.68],[.12,.46],[.12,0]],1.1,-.55);
for(const z of [-.6,.55])profile(out,.05,z);
for(let i=0;i<5;i++)box(.28,.07,.09,chrome,bucket,1.3,.03,-.44+i*.22);
const soil=mesh(new T.SphereGeometry(.5,10,7),dirt,bucket,.55,.3,0);
const rams=[[turret,[1.5,.3,.4],boom,[1.8,-.2,0]],[boom,[1.6,.45,0],stick,[-.05,.4,0]],[stick,[.6,.35,0],bucket,[.15,.45,0]]].map(([a,p,b,q])=>({a,p:new T.Vector3(...p),b,q:new T.Vector3(...q),o:cyl(.11,1,dark,scene),i:cyl(.06,1,chrome,scene)}));
let long=true;function setArm(){const a=long?6.6:4.2,b=long?5:3.2;setBoom(a);setStick(b);stick.position.x=a;bucket.position.x=b}setArm();
const UP=new T.Vector3(0,1,0);
function hydraulics(){for(const r of rams){const a=r.a.localToWorld(r.p.clone()),b=r.b.localToWorld(r.q.clone()),d=b.sub(a),L=d.length();d.normalize();
for(const [m,f,l] of [[r.o,.3,.6],[r.i,.7,.6]]){m.position.copy(a).addScaledVector(d,L*f);m.scale.y=L*l;m.quaternion.setFromUnitVectors(UP,d)}}}

/* Persekitaran */
const water=(x,y,w,d,c,o)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({color:c,transparent:true,opacity:o,roughness:.15,metalness:.3,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y,0);scene.add(m)};
water(13,-.45,10,60,0x4f7f86,.6);water(-18,-.08,18,48,0x8fb8a8,.35);
const dummy=new T.Object3D();
function many(g,m,list){const im=new T.InstancedMesh(g,m,list.length);list.forEach(([x,y,z,k=1],i)=>{dummy.position.set(x,y,z);dummy.scale.setScalar(k);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix)});im.frustumCulled=false;scene.add(im);return im}
const trees=[...Array(36)].map((_,i)=>[i%2?21+i%3*2:-6+i%5*2.5,0,i%2?-27+i*1.5:(i%4<2?-27:27)]);
many(new T.CylinderGeometry(.2,.25,1.6,6),std(0x5b3a22),trees.map(([x,,z])=>[x,.8,z]));
many(new T.ConeGeometry(1.2,3,7),std(0x2f6b32),trees.map(([x,,z])=>[x,2.9,z]));
const rice=[];for(let x=-26;x<-9.5;x+=.8)for(let z=-23;z<24;z+=1.1)if(Math.abs(z)%8>.8&&(x+27)%6>.8)rice.push([x,0,z]);
const padi=many(new T.ConeGeometry(.18,.6,4),std(0x8fbf2f),rice);
function riceUpdate(){rice.forEach(([x,,z],i)=>{const h=heightAt(x,z);dummy.position.set(x,h+.3,z);dummy.scale.setScalar(Math.abs(h+.2)<.15?1:0);dummy.updateMatrix();padi.setMatrixAt(i,dummy.matrix)});padi.instanceMatrix.needsUpdate=true}
riceUpdate();
const pebble=new T.DodecahedronGeometry(1);
const clods=[...Array(24)].map(()=>{const m=mesh(pebble,dirt,scene,0,-20,0);m.scale.setScalar(.12);return m});let ci=0;
const mc=document.createElement('canvas');mc.width=mc.height=64;{const g=mc.getContext('2d');g.fillStyle='rgba(35,20,8,.3)';g.fillRect(0,0,64,64);g.fillStyle='rgba(30,16,5,.8)';g.fillRect(8,0,18,64);g.fillRect(44,0,8,64)}
const marks=new T.InstancedMesh(new T.PlaneGeometry(.45,.72).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(mc),transparent:true,depthWrite:false}),600),mp=[];marks.frustumCulled=false;scene.add(marks);
const put=(i,x,y,z,h,k)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,h,0);dummy.scale.setScalar(k);dummy.updateMatrix();marks.setMatrixAt(i,dummy.matrix);dummy.rotation.set(0,0,0);marks.instanceMatrix.needsUpdate=true};
for(let i=0;i<600;i++)put(i,0,-20,0,0,0);
let mn=0,md=0;function mark(d){if((md+=d)<.42)return;md=0;for(const r of [-1.2,1.2]){const x=st.x+Math.sin(st.h)*r,z=st.z+Math.cos(st.h)*r,i=mn++%600;mp[i]=[x,heightAt(x,z)+.04,z,st.h];put(i,...mp[i],1)}}
const fixMarks=()=>mp.forEach((m,i)=>{if(Math.abs(heightAt(m[0],m[2])+.04-m[1])>.12)put(i,...m,0)});
const wm=new T.MeshBasicMaterial({color:0x8fd0e8}),drops=[...Array(40)].map(()=>{const m=mesh(pebble,wm,scene,0,-20,0);m.scale.set(.03,.09,.03);return m});let di=0;
const person=group(scene),skin=std(0xc98d62),vest=std(0xff7a00),jeans=std(0x2c4a70);person.visible=false;
box(.3,.6,.45,vest,person,0,1.15,0);mesh(new T.SphereGeometry(.17,12,9),skin,person,0,1.65,0);cyl(.19,.12,paint,person,0,1.8,0);
const limbs=[[-.13,.85,jeans,.85],[.13,.85,jeans,.85],[.3,1.4,vest,.62],[-.3,1.4,vest,.62]].map(([z,y,m,l])=>{const g=group(person,0,y,z);box(.17,l,.16,m,g,0,-l/2,0);return g});
let walk=0;
function mudVol(){let v=0;for(let i=0;i<pos.count;i++)if(clean(pos.getX(i),pos.getZ(i)))v+=Math.max(0,pos.getY(i)-BED);return v}
const MUD=mudVol();
/* Keadaan dan UI */
let load=0,running=false,started=false;
const st={x:0,z:0,h:0,v:0,w:0,sw:0,b:.6,s:-1.4,k:-.8};
const ov=$('#screen'),panel=$('#panel');
function show(title,html,btns){running=false;if(au)au.suspend();clearInput();ov.hidden=false;panel.innerHTML=`<h1>${title}</h1>${html}`;
for(const [t,f] of btns){const b=document.createElement('button');b.textContent=t;b.onclick=f;panel.append(b)}}
/* Bunyi */
let au=null,snd,mute=false,effort=0,arm=0,rev=0,clk=0;
function audioStart(){const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return;if(au){au.resume();return}au=new AC();
const out=au.createDynamicsCompressor();out.connect(au.destination);
const gain=(v,to=out)=>{const g=au.createGain();g.gain.value=v;g.connect(to);return g};
const filt=(type,f,to)=>{const n=au.createBiquadFilter();n.type=type;n.frequency.value=f;n.connect(to);return n};
const osc=(type,f,to)=>{const o=au.createOscillator();o.type=type;o.frequency.value=f;o.connect(to);o.start();return o};
const buf=au.createBuffer(1,au.sampleRate,au.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
const noise=to=>{const n=au.createBufferSource();n.buffer=buf;n.loop=true;n.connect(to);n.start();return n};
const eng=gain(.2),lp=filt('lowpass',320,eng),chug=gain(.7,lp);
const o1=osc('sawtooth',36,chug),o2=osc('square',54,gain(.35,chug)),o3=osc('sawtooth',72.6,gain(.5,chug));
const am=gain(.3,chug.gain),lfo=osc('square',12,am);
const ex=gain(.15),exf=filt('lowpass',500,ex);noise(exf);
const hy=gain(0),h1=osc('triangle',420,filt('bandpass',600,hy));
snd={out,buf,eng,lp,o1,o2,o3,lfo,ex,exf,hy,h1,gain,filt}}
function clank(v){const t=au.currentTime,g=snd.gain(v);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);
const base=260+Math.random()*180;for(const r of [1,2.76,5.4]){const o=au.createOscillator();o.type='triangle';o.frequency.value=base*r;o.connect(g);o.start(t);o.stop(t+.2)}
const n=au.createBufferSource();n.buffer=snd.buf;n.connect(snd.filt('bandpass',2500,g));n.start(t,Math.random()*.8,.05);n.onended=()=>setTimeout(()=>g.disconnect(),300)}
function thud(v){const t=au.currentTime,g=snd.gain(v);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);
const o=au.createOscillator();o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);o.connect(g);o.start(t);o.stop(t+.17);
const n=au.createBufferSource();n.buffer=snd.buf;n.connect(snd.filt('lowpass',380,g));n.start(t,Math.random()*.8,.08);n.onended=()=>setTimeout(()=>g.disconnect(),300)}
function sound(dt){if(!au||!snd)return;rev+=(effort-rev)*Math.min(1,dt*3);const t=au.currentTime,set=(p,v)=>p.setTargetAtTime(v,t,.08),f=36+rev*30;
set(snd.o1.frequency,f);set(snd.o2.frequency,f*1.5);set(snd.o3.frequency,f*2.02);set(snd.lfo.frequency,f/3);
set(snd.lp.frequency,320+rev*900);set(snd.eng.gain,.16+rev*.45);set(snd.exf.frequency,500+rev*1500);set(snd.ex.gain,.12+rev*.25);
set(snd.hy.gain,arm*.09);set(snd.h1.frequency,380+arm*260);
const move=Math.max(Math.abs(st.v)/3,Math.abs(st.w)/.9);clk-=dt;
if(clk<=0){if(move>.08){thud(.5+Math.random()*.25);if(Math.random()<.25)clank(.03);clk=.3-.1*Math.min(1,move)}else if(arm>.3){clank(.03+Math.random()*.03);clk=.4+Math.random()*.7}else clk=.1}
set(snd.out.threshold,-18)}
const play=()=>{if(!mute)audioStart();else au=au&&(au.suspend(),au);ov.hidden=true;$('#hud').hidden=false;running=started=true};
const menu=()=>show('Excavator Simulator 3D','<p>Mod bebas: bersihkan sungai dan keluarkan lumpur.</p>',[['Main',play],['Tetapan',()=>settings(menu)]]);
const pause=()=>show('Dijeda','',[['Sambung',play],['Tetapan',()=>settings(pause)],['Menu utama',menu]]);
const settings=back=>show('Tetapan','',[[`Bayang: ${sun.castShadow?'hidup':'mati'}`,()=>{sun.castShadow=!sun.castShadow;settings(back)}],[`Bunyi: ${mute?'mati':'hidup'}`,()=>{mute=!mute;settings(back)}],['Reset tapak',()=>location.reload()],['Kembali',back]]);

/* Input */
function joystick(sel){const el=$(sel),knob=$(sel+' i');let id=null;const j={x:0,y:0,stop(){id=null;j.x=j.y=0;knob.style.transform=''}};
const mv=e=>{if(e.pointerId!==id)return;const r=el.getBoundingClientRect();const x=(e.clientX-r.left-r.width/2)/45,y=(e.clientY-r.top-r.height/2)/45,l=Math.max(1,Math.hypot(x,y));j.x=x/l;j.y=y/l;knob.style.transform=`translate(${j.x*36}px,${j.y*36}px)`};
el.onpointerdown=e=>{id=e.pointerId;el.setPointerCapture(id);mv(e)};el.onpointermove=mv;el.onpointerup=el.onpointercancel=e=>{if(e.pointerId===id)j.stop()};return j}
const JL=joystick('#joyL'),JR=joystick('#joyR');
const held=new Set(),keys={KeyW:'fw',KeyS:'bk',KeyA:'tl',KeyD:'tr',KeyQ:'swL',KeyE:'swR',KeyR:'bmU',KeyF:'bmD',KeyT:'stO',KeyG:'stI',KeyZ:'bkC',KeyX:'bkO'};
function clearInput(){held.clear();for(const j of [JL,JR])j.stop();document.querySelectorAll('.on').forEach(b=>b.classList.remove('on'))}
let foot=false;const cam={look:0,yaw:.6,pitch:.42,d:14,mode:0};
const camSet=m=>{cam.mode=m%(foot?3:4);cam.look=0;glass.visible=cam.mode!=3;man.visible=!foot&&cam.mode!=3;camera.fov=cam.mode==3?75:55;camera.updateProjectionMatrix();[cam.yaw,cam.pitch,cam.d]=[[.6,.42,14],[1.57,.2,13],[0,1.1,18],[0,0,14]][cam.mode]};
const UI={cockpit:()=>{if(foot)return;if(cam.mode!=3)camSet(3);else if(!cam.look)cam.look=Math.PI/2;else if(cam.look>0)cam.look=-Math.PI/2;else camSet(0)},
exit:()=>{const p=person.position;if(foot&&Math.hypot(p.x-st.x,p.z-st.z)>4){const b=$('[data-ui=exit]');b.textContent='Dekati dulu';setTimeout(()=>b.textContent=foot?'Naik':'Keluar',1200);return}
foot=!foot;if(foot){p.x=st.x-Math.sin(st.h)*2.6;p.z=st.z-Math.cos(st.h)*2.6}camSet(0);if(foot)cam.d=8;person.visible=foot;$('[data-ui=exit]').textContent=foot?'Naik':'Keluar'},arm:()=>{long=!long;setArm()},pause,cam:()=>camSet(cam.mode+1),reset:()=>camSet(0)};
document.querySelectorAll('[data-ui]').forEach(b=>b.onclick=()=>UI[b.dataset.ui]());
addEventListener('keydown',e=>{if(keys[e.code])held.add(keys[e.code]);if(e.repeat)return;
if(e.code=='KeyC')UI.cam();if(e.code=='KeyV')UI.reset();if((e.code=='KeyP'||e.code=='Escape')&&started)running?pause():play()});
addEventListener('keyup',e=>held.delete(keys[e.code]));addEventListener('blur',clearInput);addEventListener('contextmenu',e=>e.preventDefault());
document.querySelectorAll('[data-a]').forEach(b=>{const up=()=>{held.delete(b.dataset.a);b.classList.remove('on')};
b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(b.dataset.a);b.classList.add('on')};b.onpointerup=b.onpointercancel=b.onlostpointercapture=up});
const fingers=new Map(),cv=R.domElement;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY])};
cv.onpointermove=e=>{const p=fingers.get(e.pointerId);if(!p)return;const q=[e.clientX,e.clientY];
if(fingers.size==1){cam.yaw-=(q[0]-p[0])*.008;cam.pitch=clamp(cam.pitch+(q[1]-p[1])*.005,cam.mode==3?-.6:.05,cam.mode==3?.7:1.4)}
else{const o=[...fingers].find(f=>f[0]!==e.pointerId)[1],d=a=>Math.hypot(a[0]-o[0],a[1]-o[1]);cam.d=clamp(cam.d*d(p)/Math.max(1,d(q)),6,35)}
fingers.set(e.pointerId,q)};
cv.onpointerup=cv.onpointercancel=e=>fingers.delete(e.pointerId);
cv.onwheel=e=>cam.d=clamp(cam.d+e.deltaY*.01,6,35);

/* Kemas kini */
const axis=(p,n)=>(held.has(p)?1:0)-(held.has(n)?1:0),v3=new T.Vector3(),CAP=2;
function move(dt){let drive=axis('fw','bk'),turn=axis('tl','tr'),ctl=v=>clamp(Math.abs(v)<.12?0:v,-1,1),
swing=ctl(axis('swL','swR')-JL.x),out=ctl(axis('stO','stI')-JL.y),lift=ctl(axis('bmU','bmD')+JR.y),open=ctl(axis('bkO','bkC')+JR.x);
arm=Math.max(Math.abs(swing),Math.abs(out),Math.abs(lift),Math.abs(open));effort=Math.min(1,Math.max(arm,Math.abs(drive),Math.abs(turn)));
if(foot){const f=clamp(drive-JL.y,-1,1),r=clamp(JL.x-turn,-1,1),a=st.h+cam.yaw,dx=(Math.cos(a)*f+Math.sin(a)*r)*2.6*dt,dz=(-Math.sin(a)*f+Math.cos(a)*r)*2.6*dt,p=person.position,x=clamp(p.x+dx,-27,7.6),z=clamp(p.z+dz,-28,28);
if(Math.hypot(x-st.x,z-st.z)>1.9){p.x=x;p.z=z}const m=Math.abs(f)+Math.abs(r)>.1;if(m){person.rotation.y=Math.atan2(-dz,dx);walk+=dt*9}
p.y=heightAt(p.x,p.z);limbs.forEach((l,i)=>l.rotation.z=m?Math.sin(walk)*(i==1||i==2?-.6:.6):0);drive=turn=swing=out=lift=open=0}
pedals.forEach((g,i)=>g.rotation.z=-clamp(drive+(i?-turn:turn),-1,1)*.35);
levers[0].rotation.set(-swing*.45,0,-out*.45);levers[1].rotation.set(open*.45,0,lift*.45);
const k=Math.min(1,dt*5);
st.v+=(drive*3-st.v)*k;st.w+=(turn*.9-st.w)*k;st.h+=st.w*dt;
const nx=st.x+Math.cos(st.h)*st.v*dt,nz=st.z-Math.sin(st.h)*st.v*dt;
if(nx>-26&&nx<6&&Math.abs(nz)<26){st.x=nx;st.z=nz}else st.v=0;
mark(Math.abs(st.v)*dt+Math.abs(st.w)*dt);for(const s of [-1,1])phase[s]+=(st.v+s*st.w*1.2)*dt;
for(const {w,s} of wheels)w.rotation.y=-phase[s]/.4;
st.sw+=swing*.8*dt;st.b=clamp(st.b+lift*.55*dt,-.35,1.15);st.s=clamp(st.s+out*.7*dt,-2.5,-.4);st.k=clamp(st.k+open*1.2*dt,-2.4,1.1);
const at=(f,r)=>heightAt(st.x+Math.cos(st.h)*f+Math.sin(st.h)*r,st.z-Math.sin(st.h)*f+Math.cos(st.h)*r);
const a=at(1.6,-1.2),b=at(1.6,1.2),c=at(-1.6,-1.2),d=at(-1.6,1.2);
ex.position.x=st.x;ex.position.z=st.z;ex.position.y+=((a+b+c+d)/4-ex.position.y)*k;ex.rotation.y=st.h;
ex.rotation.z+=(Math.atan((a+b-c-d)/6.4)-ex.rotation.z)*k;ex.rotation.x+=(Math.atan((a+c-b-d)/4.8)-ex.rotation.x)*k;
turret.rotation.y=st.sw;boom.rotation.z=st.b;stick.rotation.z=st.s;bucket.rotation.z=st.k;tracks();ex.updateMatrixWorld(true);hydraulics()}
function spray(p){const c=clods[ci++%40];c.position.set(p.x+Math.random()*.6-.3,p.y,p.z+Math.random()*.6-.3);c.userData.v=0}
function work(dt){const angle=st.b+st.s+st.k,pouring=Math.cos(angle)>.35;
if(!pouring){let budget=Math.min(CAP-load,2.5*dt);
for(const [x,y] of [[1.35,0],[.85,.45],[.4,.8]])for(const z of [-.4,0,.4]){if(budget<=1e-5)break;bucket.localToWorld(v3.set(x,y,z));
if(v3.y<heightAt(v3.x,v3.z)-.02){each(v3.x,v3.z,.6,n=>{const h=pos.getY(n),drop=Math.min(h-Math.max(v3.y,DEEP),budget/(CELL*CELL),dt*4);
if(drop>0){wet[n]=0;if(river(pos.getX(n))){muddy=true;drip=6}setH(n,h-drop);budget-=drop*CELL*CELL;load+=drop*CELL*CELL}});if(Math.random()<.15)spray(v3)}}}
else if(load>0){const q=Math.min(load,1.4*dt);load-=q;bucket.localToWorld(v3.set(.7,.2,0));spray(v3);
let sum=0;const list=[];each(v3.x,v3.z,1,(n,d)=>{list.push([n,1-d]);sum+=1-d});for(const [n,w] of list)if(muddy&&!river(pos.getX(n)))wet[n]=1;for(const [n,w] of list)setH(n,pos.getY(n)+q*w/sum/(CELL*CELL))}
soil.visible=load>.02;soil.scale.set(.8+load*.2,.2+load*.3,1);
}
let last=0,tick=0;
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||0);last=t;
if(running){move(dt);work(dt);sound(dt);
if(load<.02)muddy=false;else if(muddy&&(drip-=dt)>0){const d=drops[di++%40];bucket.localToWorld(d.position.set(.2+Math.random(),.25,Math.random()-.5));d.userData.v=0}
for(const c of [...clods,...drops]){if(c.position.y<-10)continue;c.userData.v-=12*dt;c.position.y+=c.userData.v*dt;if(c.position.y<heightAt(c.position.x,c.position.z))c.position.y=-20}
if((tick+=dt)>.25){tick=0;if(dirty){geo.computeVertexNormals();pos.needsUpdate=geo.attributes.color.needsUpdate=geo.attributes.normal.needsUpdate=true;dirty=false}
riceUpdate();fixMarks();const p=clamp(1-mudVol()/MUD,0,1);$('#money').textContent=Math.round(p*100)+'%';$('#obj').textContent='Lumpur sungai dibersihkan';$('#prog').value=p;$('#load').textContent=`Bucket ${load.toFixed(1)} / ${CAP} m³`}
if(dirty){pos.needsUpdate=geo.attributes.color.needsUpdate=true}}
const c=foot?person.position:ex.position;
if(cam.mode==3){const p=.38+cam.pitch;turret.localToWorld(camera.position.set(.15,2.08,-.7));
camera.lookAt(turret.localToWorld(v3.set(.15+Math.cos(cam.yaw+cam.look)*Math.cos(p)*5,2.08-Math.sin(p)*5,-.7+Math.sin(cam.yaw+cam.look)*Math.cos(p)*5)))}
else{const yaw=st.h+cam.yaw,r=Math.cos(cam.pitch)*cam.d;camera.position.set(c.x-Math.cos(yaw)*r,c.y+1.5+Math.sin(cam.pitch)*cam.d,c.z+Math.sin(yaw)*r);camera.lookAt(c.x,c.y+1.5,c.z)}
sun.position.set(c.x+15,25,c.z+10);sun.target.position.copy(c);R.render(scene,camera)}
move(1);work(0);menu();requestAnimationFrame(loop);
})();
