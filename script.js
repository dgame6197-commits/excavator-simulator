'use strict';
const T=THREE,$=q=>document.querySelector(q),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const R=new T.WebGLRenderer({antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
document.body.prepend(R.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x9fc9e8);scene.fog=new T.Fog(0x9fc9e8,45,110);
const camera=new T.PerspectiveCamera(55,1,.1,300);
const resize=()=>{R.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};
addEventListener('resize',resize);resize();
scene.add(new T.HemisphereLight(0xdcefff,0x6b4a2b,.7));
const sun=new T.DirectionalLight(0xfff0d0,.95);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0008;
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
const SIZE=60,N=150,CELL=SIZE/N,DEEP=-4;
const geo=new T.PlaneGeometry(SIZE,SIZE,N,N);geo.rotateX(-Math.PI/2);
const pos=geo.attributes.position,col=new Float32Array(pos.count*3);geo.setAttribute('color',new T.BufferAttribute(col,3));
const zones=[{x:10,z:0,w:5,d:5},{x:0,z:11,w:12,d:2},{x:-10,z:8,w:6,d:6},{x:4,z:-9,w:4,d:3},{x:-11,z:-7,w:8,d:8}];
const inZone=(x,z,a)=>Math.abs(x-a.x)<a.w/2&&Math.abs(z-a.z)<a.d/2;
function paintV(i){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
let c=inZone(x,z,{x:12,z:-12,w:10,d:9})?[.85,.7,.42]:[.55,.36,.21];const k=y<0?Math.max(.45,1+y*.22):1+Math.min(y,2)*.08;
col.set([c[0]*k,c[1]*k,c[2]*k],i*3)}
for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);let h=0;
for(const [a,b,H,r] of [[-6,15,2,4],[15,-13,1.6,4],[18,12,2.4,5]])h+=Math.max(0,H*(1-Math.hypot(x-a,z-b)/r));
if(inZone(x,z,zones[4]))h+=1.2*Math.max(0,Math.sin(x*1.6)*Math.sin(z*1.6));
pos.setY(i,h);paintV(i)}
geo.computeVertexNormals();
const ground=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,map:tex('#e8e0d8',5000,14),roughness:1}));
ground.receiveShadow=true;ground.frustumCulled=false;scene.add(ground);
let dirty=false;
function each(x,z,r,fn){const g=v=>clamp(Math.round((v+SIZE/2)/CELL),0,N),r2=Math.ceil(r/CELL),cx=g(x),cz=g(z);
for(let j=Math.max(0,cz-r2);j<=Math.min(N,cz+r2);j++)for(let i=Math.max(0,cx-r2);i<=Math.min(N,cx+r2);i++){
const n=j*(N+1)+i,d=Math.hypot(pos.getX(n)-x,pos.getZ(n)-z);if(d<r)fn(n,d)}}
function heightAt(x,z){const u=clamp((x+SIZE/2)/CELL,0,N-.001),v=clamp((z+SIZE/2)/CELL,0,N-.001),i=u|0,j=v|0,a=u-i,b=v-j,h=(p,q)=>pos.getY(q*(N+1)+p);
return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b}
function setH(n,h){pos.setY(n,h);paintV(n);dirty=true}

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
box(.4,.5,.45,dark,turret,.15,1.05,-.7);cyl(.14,.45,std(0xff7a00),turret,.2,1.6,-.7);mesh(new T.SphereGeometry(.14),std(0x8a5a3c),turret,.2,1.97,-.7);
cyl(.09,.14,std(0xff8800),turret,.1,2.45,-.7);
for(const z of [-1,-.4,.95])box(.1,.16,.22,lamp,turret,1.35,z>0?.45:2.25,z);
function beam(p,len,h,w){box(len,h,w,paint,p,len/2,0,0);for(const x of [0,len]){cyl(h*.55,w+.14,steel,p,x,0,0).rotation.x=Math.PI/2}}
const boom=group(turret,.8,.55,.4);beam(boom,4.2,.42,.38);
const stick=group(boom,4.2,0,0);beam(stick,3.2,.3,.3);
const bucket=group(stick,3.2,0,0);
function profile(pts,depth,z){const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),steel,bucket,0,0,z)}
const out=[[0,0],[0,.55],[.4,.82],[1.2,.05]];
profile([...out,[1.08,0],[.4,.68],[.12,.46],[.12,0]],1.1,-.55);
for(const z of [-.6,.55])profile(out,.05,z);
for(let i=0;i<5;i++)box(.28,.07,.09,chrome,bucket,1.3,.03,-.44+i*.22);
const soil=mesh(new T.SphereGeometry(.5,10,7),dirt,bucket,.55,.3,0);
const rams=[[turret,[1.5,.3,.4],boom,[1.8,-.2,0]],[boom,[1.6,.45,0],stick,[-.05,.4,0]],[stick,[.6,.35,0],bucket,[.15,.45,0]]].map(([a,p,b,q])=>({a,p:new T.Vector3(...p),b,q:new T.Vector3(...q),o:cyl(.11,1,dark,scene),i:cyl(.06,1,chrome,scene)}));
const UP=new T.Vector3(0,1,0);
function hydraulics(){for(const r of rams){const a=r.a.localToWorld(r.p.clone()),b=r.b.localToWorld(r.q.clone()),d=b.sub(a),L=d.length();d.normalize();
for(const [m,f,l] of [[r.o,.3,.6],[r.i,.7,.6]]){m.position.copy(a).addScaledVector(d,L*f);m.scale.y=L*l;m.quaternion.setFromUnitVectors(UP,d)}}}

/* Persekitaran */
for(let i=0;i<60;i++){const a=i*2.4,r=24+i%5,x=Math.cos(a)*r,z=Math.sin(a)*r;cyl(.2,1.6,std(0x5b3a22),scene,x,.8,z);mesh(new T.ConeGeometry(1.2,3,8),std(0x2f6b32),scene,x,2.9,z)}
const tuft=new T.ConeGeometry(.12,.4,4),grass=std(0x5d8a34);
for(let i=0;i<300;i++){const a=Math.random()*7,r=20+Math.random()*9;mesh(tuft,grass,scene,Math.cos(a)*r,.2,Math.sin(a)*r).castShadow=false}
const pebble=new T.DodecahedronGeometry(1);
for(let i=0;i<120;i++){const x=Math.random()*50-25,z=Math.random()*50-25;if(zones.some(a=>inZone(x,z,a)))continue;mesh(pebble,rock,scene,x,heightAt(x,z),z).scale.setScalar(.05+Math.random()*.14)}
for(let v=-29;v<=29;v+=2)for(const [x,z,q] of [[v,-29,0],[v,29,0],[-29,v,1],[29,v,1]]){const g=group(scene,x,0,z);g.rotation.y=q*Math.PI/2;box(.1,1.2,.1,steel,g,-1,.6,0);for(const y of [.6,1.1])box(2,.12,.05,std(0xe8622a),g,0,y,0)}
function sign(text,x,z){const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');g.fillStyle='#f2b705';g.fillRect(0,0,256,96);g.fillStyle='#111';g.font='bold 30px sans-serif';g.textAlign='center';g.fillText(text,128,58);
cyl(.06,1.2,steel,scene,x,.6,z);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));s.position.set(x,1.6,z);s.scale.set(2,.75,1);scene.add(s)}
sign('LUBANG',12.8,-2.8);sign('PARIT',6.5,12.5);sign('BUANG TANAH',-13.2,11.5);sign('RATAKAN',-15.3,-11.3);sign('AWAS JENTERA',0,-14);
const truck=group(scene,4,0,-9);
box(5.8,.35,1.8,dark,truck,.7,.85,0);box(4,.15,2.8,steel,truck,0,1.25,0);
for(const z of [-1.4,1.4])box(4,.9,.12,paint,truck,0,1.75,z);for(const x of [-2,2])box(.12,.9,2.8,paint,truck,x,1.75,0);
box(1.6,1.8,2.4,std(0x2868a8,.4,.4),truck,3.1,1.9,0);box(.05,.7,2,glass,truck,3.93,2.3,0);
for(const x of [-1.3,.3,3.1])for(const z of [-1.2,1.2])cyl(.65,.5,dark,truck,x,.65,z).rotation.x=Math.PI/2;
const heap=mesh(new T.ConeGeometry(1.3,1,16),dirt,truck,0,1.4,0);
const marker=new T.LineLoop(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x39ff88}));marker.frustumCulled=false;scene.add(marker);
const clods=[...Array(40)].map(()=>{const m=mesh(pebble,dirt,scene,0,-20,0);m.scale.setScalar(.1);return m});let ci=0;

/* Keadaan, misi, UI */
let save={money:0,done:[]};try{save={...save,...JSON.parse(localStorage.getItem('exsim'))}}catch(e){}
const store=()=>{try{localStorage.setItem('exsim',JSON.stringify(save))}catch(e){}};
const M=[['Korek lubang sedalam 1.5 m',500],['Korek parit (60% kawasan, dalam 0.6 m)',800],['Pindahkan 6 m³ ke zon buang',700],['Muatkan 6 m³ ke dalam lori',1000],['Ratakan kawasan (90% rata)',1200]];
let mi=0,prog=0,moved=0,truckLoad=0,load=0,running=false,started=false;
const st={x:0,z:0,h:0,v:0,w:0,sw:0,b:.7,s:-1.4,k:-.8};
function setMission(i){mi=i;moved=truckLoad=prog=0;const a=zones[i],p=[];
for(const [ax,az,bx,bz] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])for(let t=0;t<12;t++){const x=a.x+a.w/2*(ax+(bx-ax)*t/12),z=a.z+a.d/2*(az+(bz-az)*t/12);p.push(new T.Vector3(x,Math.max(0,heightAt(x,z))+(i==3?2.6:.12),z))}
marker.geometry.dispose();marker.geometry=new T.BufferGeometry().setFromPoints(p)}
function progress(){const a=zones[mi];let n=0,ok=0,low=0;
if(mi==2)return moved/6;if(mi==3)return truckLoad/6;
each(a.x,a.z,Math.hypot(a.w,a.d)/2,i=>{if(!inZone(pos.getX(i),pos.getZ(i),a))return;const h=pos.getY(i);n++;low=Math.min(low,h);if(mi==1?h<-.6:Math.abs(h)<.2)ok++});
return mi==0?-low/1.5:ok/n/(mi==1?.6:.9)}
const ov=$('#screen'),panel=$('#panel');
function show(title,html,btns){running=false;clearInput();ov.hidden=false;panel.innerHTML=`<h1>${title}</h1>${html}`;
for(const [t,f] of btns){const b=document.createElement('button');b.textContent=t;b.onclick=f;panel.append(b)}}
const play=()=>{ov.hidden=true;$('#hud').hidden=false;running=started=true};
const menu=()=>show('Excavator Simulator 3D<br><small>Crawler Edition</small>',`<p>Wang anda: RM${save.money}</p>`,[['Main',play],['Pilih misi',missions],['Tetapan',()=>settings(menu)]]);
const missions=()=>show('Pilih misi','',[...M.map((m,i)=>[`${save.done.includes(i)?'✓ ':''}${m[0]} (RM${m[1]})`,()=>{setMission(i);play()}]),['Kembali',menu]]);
const pause=()=>show('Dijeda','<p>W/S gerak, A/D belok, Q/E kabin, R/F boom, T/G stick, Z/X tutup/buka bucket, C kamera, V reset.</p>',[['Sambung',play],['Pilih misi',missions],['Tetapan',()=>settings(pause)],['Menu utama',menu]]);
const settings=back=>show('Tetapan','',[[`Bayang: ${sun.castShadow?'hidup':'mati'}`,()=>{sun.castShadow=!sun.castShadow;settings(back)}],['Padam kemajuan dan reset tapak',()=>{try{localStorage.removeItem('exsim')}catch(e){}location.reload()}],['Kembali',back]]);

/* Input */
const held=new Set(),keys={KeyW:'fw',KeyS:'bk',KeyA:'tl',KeyD:'tr',KeyQ:'swL',KeyE:'swR',KeyR:'bmU',KeyF:'bmD',KeyT:'stO',KeyG:'stI',KeyZ:'bkC',KeyX:'bkO'};
let joy={x:0,y:0},joyId=null;const knob=$('#joy i');
function clearInput(){held.clear();joy={x:0,y:0};joyId=null;knob.style.transform='';document.querySelectorAll('.on').forEach(b=>b.classList.remove('on'))}
const cam={yaw:.6,pitch:.42,d:14,mode:0};
const camSet=m=>{cam.mode=m%3;[cam.yaw,cam.pitch,cam.d]=[[.6,.42,14],[1.57,.2,13],[0,1.1,18]][cam.mode]};
const UI={pause,cam:()=>camSet(cam.mode+1),reset:()=>camSet(0)};
document.querySelectorAll('[data-ui]').forEach(b=>b.onclick=()=>UI[b.dataset.ui]());
addEventListener('keydown',e=>{if(keys[e.code])held.add(keys[e.code]);if(e.repeat)return;
if(e.code=='KeyC')UI.cam();if(e.code=='KeyV')UI.reset();if((e.code=='KeyP'||e.code=='Escape')&&started)running?pause():play()});
addEventListener('keyup',e=>held.delete(keys[e.code]));addEventListener('blur',clearInput);addEventListener('contextmenu',e=>e.preventDefault());
document.querySelectorAll('[data-a]').forEach(b=>{const up=()=>{held.delete(b.dataset.a);b.classList.remove('on')};
b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(b.dataset.a);b.classList.add('on')};b.onpointerup=b.onpointercancel=b.onlostpointercapture=up});
const J=$('#joy');
function joyMove(e){if(e.pointerId!==joyId)return;const r=J.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/50,y=(e.clientY-r.top-r.height/2)/50;const l=Math.max(1,Math.hypot(x,y));joy={x:x/l,y:y/l};knob.style.transform=`translate(${joy.x*40}px,${joy.y*40}px)`}
J.onpointerdown=e=>{joyId=e.pointerId;J.setPointerCapture(joyId);joyMove(e)};J.onpointermove=joyMove;
J.onpointerup=J.onpointercancel=e=>{if(e.pointerId!==joyId)return;joyId=null;joy={x:0,y:0};knob.style.transform=''};
const fingers=new Map(),cv=R.domElement;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY])};
cv.onpointermove=e=>{const p=fingers.get(e.pointerId);if(!p)return;const q=[e.clientX,e.clientY];
if(fingers.size==1){cam.yaw-=(q[0]-p[0])*.008;cam.pitch=clamp(cam.pitch+(q[1]-p[1])*.005,.05,1.4)}
else{const o=[...fingers].find(f=>f[0]!==e.pointerId)[1],d=a=>Math.hypot(a[0]-o[0],a[1]-o[1]);cam.d=clamp(cam.d*d(p)/Math.max(1,d(q)),6,35)}
fingers.set(e.pointerId,q)};
cv.onpointerup=cv.onpointercancel=e=>fingers.delete(e.pointerId);
cv.onwheel=e=>cam.d=clamp(cam.d+e.deltaY*.01,6,35);

/* Kemas kini */
const axis=(p,n)=>(held.has(p)?1:0)-(held.has(n)?1:0),v3=new T.Vector3(),CAP=2;
function move(dt){const drive=clamp(axis('fw','bk')-joy.y,-1,1),turn=clamp(axis('tl','tr')-joy.x,-1,1),k=Math.min(1,dt*5);
st.v+=(drive*3-st.v)*k;st.w+=(turn*.9-st.w)*k;st.h+=st.w*dt;
const nx=st.x+Math.cos(st.h)*st.v*dt,nz=st.z-Math.sin(st.h)*st.v*dt;
if(Math.abs(nx)<26&&Math.abs(nz)<26&&!(nx>0&&nx<10&&nz>-12&&nz<-6)){st.x=nx;st.z=nz}else st.v=0;
for(const s of [-1,1])phase[s]+=(st.v+s*st.w*1.2)*dt;
for(const {w,s} of wheels)w.rotation.y=-phase[s]/.4;
st.sw+=axis('swL','swR')*.8*dt;st.b=clamp(st.b+axis('bmU','bmD')*.55*dt,-.35,1.15);st.s=clamp(st.s+axis('stO','stI')*.7*dt,-2.5,-.4);st.k=clamp(st.k+axis('bkO','bkC')*1.2*dt,-2.4,1.1);
const at=(f,r)=>heightAt(st.x+Math.cos(st.h)*f+Math.sin(st.h)*r,st.z-Math.sin(st.h)*f+Math.cos(st.h)*r);
const a=at(1.6,-1.2),b=at(1.6,1.2),c=at(-1.6,-1.2),d=at(-1.6,1.2);
ex.position.x=st.x;ex.position.z=st.z;ex.position.y+=((a+b+c+d)/4-ex.position.y)*k;ex.rotation.y=st.h;
ex.rotation.z+=(Math.atan((a+b-c-d)/6.4)-ex.rotation.z)*k;ex.rotation.x+=(Math.atan((a+c-b-d)/4.8)-ex.rotation.x)*k;
turret.rotation.y=st.sw;boom.rotation.z=st.b;stick.rotation.z=st.s;bucket.rotation.z=st.k;tracks();ex.updateMatrixWorld(true);hydraulics()}
function spray(p){const c=clods[ci++%40];c.position.set(p.x+Math.random()*.6-.3,p.y,p.z+Math.random()*.6-.3);c.userData.v=0}
function work(dt){const angle=st.b+st.s+st.k,pouring=Math.cos(angle)>.35;
if(!pouring){let budget=Math.min(CAP-load,2.5*dt);
for(const [x,y] of [[1.35,0],[.85,.45],[.4,.8]])for(const z of [-.4,0,.4]){if(budget<=1e-5)break;bucket.localToWorld(v3.set(x,y,z));
if(v3.y<heightAt(v3.x,v3.z)-.02){each(v3.x,v3.z,.5,n=>{const h=pos.getY(n),drop=Math.min(h-Math.max(v3.y,DEEP),budget/(CELL*CELL),dt*4);
if(drop>0){setH(n,h-drop);budget-=drop*CELL*CELL;load+=drop*CELL*CELL}});if(Math.random()<.15)spray(v3)}}}
else if(load>0){const q=Math.min(load,1.4*dt);load-=q;bucket.localToWorld(v3.set(.7,.2,0));spray(v3);
if(inZone(v3.x,v3.z,zones[3])&&v3.y>1.3){truckLoad+=q}
else{let sum=0;const list=[];each(v3.x,v3.z,1,(n,d)=>{list.push([n,1-d]);sum+=1-d});for(const [n,w] of list)setH(n,pos.getY(n)+q*w/sum/(CELL*CELL));if(inZone(v3.x,v3.z,zones[2]))moved+=q}}
soil.visible=load>.02;soil.scale.set(.8+load*.2,.2+load*.3,1);
heap.visible=truckLoad>0;const f=Math.min(1.4,truckLoad/6);heap.scale.set(1,f,1);heap.position.y=1.32+f/2}
let last=0,tick=0;
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||0);last=t;
if(running){move(dt);work(dt);
for(const c of clods){if(c.position.y<-10)continue;c.userData.v-=12*dt;c.position.y+=c.userData.v*dt;if(c.position.y<heightAt(c.position.x,c.position.z))c.position.y=-20}
if((tick+=dt)>.25){tick=0;if(dirty){geo.computeVertexNormals();pos.needsUpdate=geo.attributes.color.needsUpdate=geo.attributes.normal.needsUpdate=true;dirty=false}
prog=Math.min(1,progress());
$('#money').textContent='RM'+save.money;$('#obj').textContent=M[mi][0];$('#prog').value=prog;$('#load').textContent=`Bucket ${load.toFixed(1)} / ${CAP} m³`;
if(prog>=1&&!save.done.includes(mi)){save.done.push(mi);save.money+=M[mi][1];store();show('Misi selesai',`<p>Ganjaran RM${M[mi][1]}</p>`,[['Misi seterusnya',missions],['Terus bermain',play]])}}
if(dirty){pos.needsUpdate=geo.attributes.color.needsUpdate=true}}
const yaw=st.h+cam.yaw,c=ex.position,r=Math.cos(cam.pitch)*cam.d;
camera.position.set(c.x-Math.cos(yaw)*r,c.y+1.5+Math.sin(cam.pitch)*cam.d,c.z+Math.sin(yaw)*r);camera.lookAt(c.x,c.y+1.5,c.z);
sun.position.set(c.x+15,25,c.z+10);sun.target.position.copy(c);R.render(scene,camera)}
setMission(0);move(1);work(0);menu();requestAnimationFrame(loop);
