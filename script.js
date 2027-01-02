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
const geo=new T.PlaneGeometry(SIZE,120,N,N*2);geo.rotateX(-Math.PI/2);geo.translate(0,0,30);
const pos=geo.attributes.position,col=new Float32Array(pos.count*3);geo.setAttribute('color',new T.BufferAttribute(col,3));
const river=x=>x>8&&x<22,paddy=(x,z)=>x>-27&&x<-9&&Math.abs(z)<24,clean=(x,z)=>x>8.5&&x<21.5&&Math.abs(z)<10;
const wet=new Uint8Array(pos.count);let muddy=false,drip=0;
function paintV(i){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
const c=wet[i]?[.17,.12,.07]:river(x)?(y>BED+.1?[.27,.14,.08]:[.72,.62,.42]):paddy(x,z)&&y<0?[.33,.27,.14]:Math.sin(x*.7+Math.sin(z*.5)*2)*Math.sin(z*.6)>.4&&y>-.05&&y<.08?[.3,.46,.13]:[.6,.3,.17];
const k=y<0?Math.max(.65,1+y*.1):1+Math.min(y,2)*.1;col.set([c[0]*k,c[1]*k,c[2]*k],i*3)}
for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);let h=0;
if(river(x))h=-1.3+.3*Math.sin(x*1.7)*Math.sin(z*.9)-(Math.sin(x*.9)*Math.sin(z*.45)>.55?.8:0);
else if(paddy(x,z))h=(Math.abs(z)%8<.6||(x+27)%6<.6)?.3:-.2;
pos.setY(i,h);paintV(i)}
geo.computeVertexNormals();
const ground=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,map:tex('#e8e0d8',5000,14),bumpMap:tex('#888',4000,20),bumpScale:.08,roughness:1}));
ground.receiveShadow=true;ground.frustumCulled=false;scene.add(ground);
let dirty=false;
function each(x,z,r,fn){const g=v=>clamp(Math.round((v+SIZE/2)/CELL),0,N),r2=Math.ceil(r/CELL),cx=g(x),cz=clamp(Math.round((z+30)/CELL),0,N*2);
for(let j=Math.max(0,cz-r2);j<=Math.min(N*2,cz+r2);j++)for(let i=Math.max(0,cx-r2);i<=Math.min(N,cx+r2);i++){
const n=j*(N+1)+i,d=Math.hypot(pos.getX(n)-x,pos.getZ(n)-z);if(d<r)fn(n,d)}}
function heightAt(x,z){if(Math.abs(x)>30||z<-30||z>90)return 0;const u=clamp((x+SIZE/2)/CELL,0,N-.001),v=clamp((z+30)/CELL,0,N*2-.001),i=u|0,j=v|0,a=u-i,b=v-j,h=(p,q)=>pos.getY(q*(N+1)+p);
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
const boom=group(turret,.8,.55,.4);const b0=group(boom),setBoom=beam(b0,4.2,.42,.38);
const stick=group(boom,4.2,0,0);const s0=group(stick),setStick=beam(s0,3.2,.3,.3);
const bucket=group(stick,3.2,0,0);
function profile(pts,depth,z){const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),steel,bucket,0,0,z)}
const out=[[0,0],[0,.55],[.4,.82],[1.2,.05]];
profile([...out,[1.08,0],[.4,.68],[.12,.46],[.12,0]],1.1,-.55);
for(const z of [-.6,.55])profile(out,.05,z);
for(let i=0;i<5;i++)box(.28,.07,.09,chrome,bucket,1.3,.03,-.44+i*.22);
const soil=mesh(new T.SphereGeometry(.5,10,7),dirt,bucket,.55,.3,0);
const rams=[[turret,[1.5,.3,.4],boom,[1.8,-.2,0]],[boom,[1.6,.45,0],stick,[-.05,.4,0]],[stick,[.6,.35,0],bucket,[.15,.45,0]]].map(([a,p,b,q])=>({a,p:new T.Vector3(...p),b,q:new T.Vector3(...q),o:cyl(.11,1,dark,scene),i:cyl(.06,1,chrome,scene)}));
/* bentuk lengan panjang ikut gambar rujukan */
const grey=std(0x3b3f43,.5,.5),redM=std(0xc8231c,.3,.5);
const b1=group(boom),s1=group(stick),shell=group(turret);
function plate(p,pts,w){return mesh(new T.ExtrudeGeometry(new T.Shape(pts.map(a=>new T.Vector2(...a))),{depth:w,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1}),paint,p,0,0,-w/2)}
plate(b1,[[-.25,-.25],[2.2,.55],[3.7,.9],[8,-.14],[8,.14],[4.1,1.55],[3,1.55],[2,1.2],[-.25,.3]],.34);
plate(s1,[[-.6,.2],[0,-.32],[6.2,-.11],[6.2,.11],[.2,.34],[-.5,.5]],.26);
for(const [p,x,y,w] of [[b1,0,0,.5],[b1,3.6,1.3,.5],[b1,8,0,.45],[s1,0,0,.45],[s1,6.2,0,.4]])cyl(.17,w,grey,p,x,y,0).rotation.x=Math.PI/2;
for(const [p,x,y] of [[b1,5.2,1.35],[s1,1.3,.36]]){box(.18,.26,.42,redM,p,x,y,0)}
box(1.16,.72,2.5,grey,shell,-1.75,.76,0);box(2.5,.3,2.46,grey,shell,-.1,.2,0);box(1.42,.45,.93,grey,shell,-.4,.8,.7);
box(1.18,.1,2.52,paint,shell,-1.75,1.18,0);
for(const z of [-1.22,1.22]){for(const x of [-2.2,-1.5,-.8])box(.04,.45,.04,grey,shell,x,1.7,z);box(1.44,.04,.04,grey,shell,-1.5,1.92,z)}
let long=true;const ram2={a:turret,p:new T.Vector3(1.5,.3,.12),b:boom,q:new T.Vector3(2.7,.75,-.28),o:cyl(.11,1,dark,scene),i:cyl(.06,1,chrome,scene)};
function setArm(){ram2.o.visible=ram2.i.visible=long;if(long&&!rams.includes(ram2))rams.push(ram2);if(!long&&rams.includes(ram2))rams.splice(rams.indexOf(ram2),1);const a=long?8:4.2,b=long?6.2:3.2;setBoom(a);setStick(b);stick.position.x=a;bucket.position.x=b;
b0.visible=s0.visible=!long;b1.visible=s1.visible=shell.visible=long;bucket.scale.set(long?1.05:1,long?1.05:1,long?1.7:1);
const at=(n,p,q)=>{rams[n].p.set(...p);rams[n].q.set(...q)};
if(long){at(0,[1.5,.3,.68],[2.7,.75,.28]);at(1,[3.3,1.65,0],[-.5,.45,0]);at(2,[1,.42,0],[.15,.45,0])}
else{at(0,[1.5,.3,.4],[1.8,-.2,0]);at(1,[1.6,.45,0],[-.05,.4,0]);at(2,[.6,.35,0],[.15,.45,0])}}setArm();
const UP=new T.Vector3(0,1,0);
function hydraulics(){for(const r of rams){const a=r.a.localToWorld(r.p.clone()),b=r.b.localToWorld(r.q.clone()),d=b.sub(a),L=d.length();d.normalize();
for(const [m,f,l] of [[r.o,.3,.6],[r.i,.7,.6]]){m.position.copy(a).addScaledVector(d,L*f);m.scale.y=L*l;m.quaternion.setFromUnitVectors(UP,d)}}}

/* Persekitaran */
const water=(x,y,w,d,c,o)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({color:c,transparent:true,opacity:o,roughness:.15,metalness:.3,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y,0);scene.add(m)};
water(15,-.45,14,120,0x2a2014,.82);scene.children[scene.children.length-1].position.z=30;water(-18,-.08,18,48,0x8fb8a8,.35);
const dummy=new T.Object3D();
function many(g,m,list){const im=new T.InstancedMesh(g,m,list.length);list.forEach(([x,y,z,k=1],i)=>{dummy.position.set(x,y,z);dummy.scale.setScalar(k);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix)});im.frustumCulled=false;scene.add(im);return im}
const trees=[...Array(36)].map((_,i)=>[i%2?25+i%3*2:-6+i%5*2.5,0,i%2?-27+i*1.5:(i%4<2?-27:27)]);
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
let stepN=0;
function step(){if(!au||!snd||mute)return;const t=au.currentTime,g=snd.gain(.18);g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);
const n=au.createBufferSource();n.buffer=snd.buf;n.connect(snd.filt('lowpass',900,g));n.start(t,Math.random()*.8,.09);n.onended=()=>g.disconnect()}
function sound(dt){const far=foot?clamp(3/Math.hypot(person.position.x-st.x,person.position.z-st.z),.08,.5):1;if(!au||!snd)return;const pw=on?far:0;rev+=(effort-rev)*Math.min(1,dt*3);const t=au.currentTime,set=(p,v)=>p.setTargetAtTime(v,t,.08),f=36+rev*30;
set(snd.o1.frequency,f);set(snd.o2.frequency,f*1.5);set(snd.o3.frequency,f*2.02);set(snd.lfo.frequency,f/3);
set(snd.lp.frequency,320+rev*900);set(snd.eng.gain,(.16+rev*.45)*pw);set(snd.exf.frequency,500+rev*1500);set(snd.ex.gain,(.12+rev*.25)*pw);
set(snd.hy.gain,arm*.09);set(snd.h1.frequency,380+arm*260);
const move=Math.max(veh?Math.abs(veh.v)/4:0,Math.abs(st.v)/3,Math.abs(st.w)/.9);clk-=dt;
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
const held=new Set(),keys={KeyW:'fw',KeyS:'bk',KeyA:'tl',KeyD:'tr',KeyQ:'swL',KeyE:'swR',KeyR:'bmU',KeyF:'bmD',KeyT:'stO',KeyG:'stI',KeyZ:'bkC',KeyX:'bkO',KeyB:'brk',Space:'act'};
function clearInput(){held.clear();for(const j of [JL,JR])j.stop();steer=0;$('#wheel').style.transform='';document.querySelectorAll('.on').forEach(b=>b.classList.remove('on'))}
let foot=false;const cam={look:0,yaw:.6,pitch:.42,d:14,mode:0};
const camSet=m=>{cam.mode=m%(foot?3:4);cam.look=0;glass.visible=cam.mode!=3;man.visible=!foot&&!veh&&cam.mode!=3;camera.fov=cam.mode==3?75:55;camera.updateProjectionMatrix();[cam.yaw,cam.pitch,cam.d]=[[.6,.36,18],[1.57,.2,13],[0,1.1,18],[0,0,14]][cam.mode]};
const UI={mode:()=>{clearInput();steerMode=!steerMode;hud();const e=$('[data-ui=eng]');e.hidden=foot;e.textContent=on?'Matikan enjin':'Hidupkan enjin'},gear:()=>{gear=-gear;hud()},cockpit:()=>{if(foot)return;if(cam.mode!=3)camSet(3);else if(!cam.look)cam.look=Math.PI/2;else if(cam.look>0)cam.look=-Math.PI/2;else camSet(0)},
exit:()=>{const p=person.position;if(foot&&Math.hypot(p.x-st.x,p.z-st.z)>4){const b=$('[data-ui=exit]');b.textContent='Dekati dulu';setTimeout(()=>b.textContent=foot?'Naik':'Keluar',1200);return}
foot=!foot;if(foot){p.x=st.x-Math.sin(st.h)*2.6;p.z=st.z-Math.cos(st.h)*2.6}camSet(0);if(foot)cam.d=8;person.visible=foot;$('[data-ui=exit]').textContent=foot?'Naik':'Keluar'},arm:()=>{long=!long;setArm()},pause,cam:()=>camSet(cam.mode+1),reset:()=>camSet(0)};
document.querySelectorAll('[data-ui]').forEach(b=>b.onclick=()=>UI[b.dataset.ui]());
addEventListener('keydown',e=>{if(keys[e.code])held.add(keys[e.code]);if(e.repeat)return;
if(e.code=='KeyH'&&running)UI.exit();if(e.code=='KeyC')UI.cam();if(e.code=='KeyV')UI.reset();if((e.code=='KeyP'||e.code=='Escape')&&started)running?pause():play()});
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
const axis=(p,n)=>(held.has(p)?1:0)-(held.has(n)?1:0),v3=new T.Vector3(),CAP=3;
function touch(){return[[1.35,0],[.4,.8],[0,.3]].some(([x,y])=>{bucket.localToWorld(v3.set(x,y,0));return v3.y<heightAt(v3.x,v3.z)+.15})}
function move(dt){const tL=axis('lf','lb'),tR=axis('rf','rb');let drive=clamp(axis('fw','bk')+(tL+tR)/2,-1,1),turn=clamp(axis('tl','tr')+(tR-tL)/2,-1,1),ctl=v=>clamp(Math.abs(v)<.12?0:v,-1,1),
swing=ctl(axis('swL','swR')-JL.x),out=ctl(axis('stO','stI')-JL.y),lift=ctl(axis('bmU','bmD')+JR.y),open=ctl(axis('bkO','bkC')+JR.x);
arm=Math.max(Math.abs(swing),Math.abs(out),Math.abs(lift),Math.abs(open));effort=Math.min(1,Math.max(arm,Math.abs(drive),Math.abs(turn)));
if(foot){const f=clamp(drive-JL.y,-1,1),r=clamp(JL.x-turn,-1,1),a=st.h+cam.yaw,dx=(Math.cos(a)*f+Math.sin(a)*r)*2.6*dt,dz=(-Math.sin(a)*f+Math.cos(a)*r)*2.6*dt,p=person.position,x=p.x+dx,z=p.z+dz;
if(free(x,z)&&!bump(p.x,p.z,x,z,.35)){p.x=x;p.z=z}const m=Math.abs(f)+Math.abs(r)>.1;if(m){person.rotation.y=Math.atan2(-dz,dx);walk+=dt*9;const n=Math.floor(walk/Math.PI);if(n!==stepN){stepN=n;step()}}
p.y=heightAt(p.x,p.z);limbs.forEach((l,i)=>l.rotation.z=m?Math.sin(walk)*(i==1||i==2?-.6:.6):0);drive=turn=swing=out=lift=open=0}
if(veh)drive=turn=swing=out=lift=open=0;
if(foot||veh)arm=0;if(foot)effort=0;
if(!on){drive=turn=swing=out=lift=open=0;arm=effort=0}
sweep=Math.abs(swing)>.2;if(on&&!foot){if(lift<-.2&&Math.abs(out)<.15&&Math.abs(open)<.15&&!held.has('act')&&(jack>0||touch()))jack=Math.min(1,jack+dt*.7);else if(lift>.1||Math.abs(out)>.15)jack=Math.max(0,jack-dt*1.2)}
pedals.forEach((g,i)=>g.rotation.z=-clamp(drive+(i?-turn:turn),-1,1)*.35);
levers[0].rotation.set(-swing*.45,0,-out*.45);levers[1].rotation.set(open*.45,0,lift*.45);
const k=Math.min(1,dt*5);
if(dm()&&!veh)[drive,turn]=pilot(drive,turn,st.v);if(!on)drive=turn=0;st.v+=(drive*3-st.v)*(dm()&&!veh&&!drive?Math.min(1,dt):k);if(!veh&&held.has('brk'))st.v*=Math.max(0,1-dt*8);st.w+=(turn*.9-st.w)*k;st.h+=st.w*dt;
const nx=st.x+Math.cos(st.h)*st.v*dt,nz=st.z-Math.sin(st.h)*st.v*dt;
if(free(nx,nz)&&!bump(st.x,st.z,nx,nz,1.8*cur.sc,st)){st.x=nx;st.z=nz}else st.v=0;
mark(Math.abs(st.v)*dt+Math.abs(st.w)*dt);for(const s of [-1,1])phase[s]+=(st.v+s*st.w*1.2)*dt;
for(const {w,s} of wheels)w.rotation.y=-phase[s]/.4;
st.sw+=swing*.8*dt;st.b=clamp(st.b+lift*.55*dt,-.35,1.15);st.s=clamp(st.s+out*.7*dt,-2.5,-.4);st.k=clamp(st.k+open*1.2*dt,-2.4,1.1);
const gnd=(x,z)=>z>55&&z<61&&x>6&&x<24?0:heightAt(x,z),at=(f,r)=>gnd(st.x+Math.cos(st.h)*f+Math.sin(st.h)*r,st.z-Math.sin(st.h)*f+Math.cos(st.h)*r);
const a=at(1.6,-1.2),b=at(1.6,1.2),c=at(-1.6,-1.2),d=at(-1.6,1.2);
ex.position.x=st.x;ex.position.z=st.z;ex.position.y+=((a+b+c+d)/4+jack*.45-ex.position.y)*k;ex.rotation.y=st.h;
ex.rotation.z+=(Math.atan((a+b-c-d)/6.4)+jack*.24*Math.cos(st.sw)-ex.rotation.z)*k;ex.rotation.x+=(Math.atan((a+c-b-d)/4.8)+jack*.24*Math.sin(st.sw)-ex.rotation.x)*k;
turret.rotation.y=st.sw;boom.rotation.z=st.b;stick.rotation.z=st.s;bucket.rotation.z=st.k;tracks();ex.updateMatrixWorld(true);hydraulics()}
function spray(p){const c=clods[ci++%24];c.position.set(p.x+Math.random()*.6-.3,p.y,p.z+Math.random()*.6-.3);c.userData.v=0}
function work(dt){const angle=st.b+st.s+st.k,pouring=Math.cos(angle)>.35;
if(!pouring&&!jack){let budget=Math.min(CAP-load,5*dt);
for(const [x,y] of [[1.35,0],[.85,.45],[.4,.8]])for(const z of mis?[0]:[-.55,0,.55]){if(budget<=1e-5)break;bucket.localToWorld(v3.set(x,y,z));
if(v3.y<heightAt(v3.x,v3.z)-.02){each(v3.x,v3.z,mis?.7:.9,(n,d)=>{const h=pos.getY(n),drop=Math.min(h-Math.max(v3.y+(mis?d*1.2:0),DEEP),budget/(CELL*CELL),dt*4);
if(drop>0){wet[n]=0;if(river(pos.getX(n))){muddy=true;drip=6}setH(n,h-drop);budget-=drop*CELL*CELL;load+=drop*CELL*CELL}});scrape(v3);if(Math.random()<.15)spray(v3)}}}
else if(load>0){const q=Math.min(load,1.4*dt);load-=q;bucket.localToWorld(v3.set(.7,.2,0));spray(v3);
let sum=0;const list=[];if(!catchSoil(v3,q))each(v3.x,v3.z,1,(n,d)=>{list.push([n,1-d]);sum+=1-d});for(const [n,w] of list)if(muddy&&!river(pos.getX(n)))wet[n]=1;for(const [n,w] of list)setH(n,pos.getY(n)+q*w/sum/(CELL*CELL))}
soil.visible=load>.02;soil.scale.set(.8+load*.2,.2+load*.3,1);
}
let last=0,tick=0;
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||0);last=t;
if(running){move(dt);work(dt);world(dt);kg(dt);sound(dt);
if(load<.02)muddy=false;else if(muddy&&(drip-=dt)>0){const d=drops[di++%40];bucket.localToWorld(d.position.set(.2+Math.random(),.25,Math.random()-.5));d.userData.v=0}
for(const c of [...clods,...drops]){if(c.position.y<-10)continue;c.userData.v-=12*dt;c.position.y+=c.userData.v*dt;if(c.position.y<heightAt(c.position.x,c.position.z))c.position.y=-20}
if((tick+=dt)>.25){tick=0;if(dirty){geo.computeVertexNormals();pos.needsUpdate=geo.attributes.color.needsUpdate=geo.attributes.normal.needsUpdate=true;dirty=false}
riceUpdate();fixMarks();scrubFix();scrapeFix();const p=clamp(1-mudVol()/MUD,0,1);$('#money').textContent=Math.round(p*100)+'%';if(!veh)$('#obj').textContent=`Lumpur sungai · sampah diangkat ${got}/60`;$('#prog').value=p;if(mis)misHud();$('#load').textContent=`Bucket ${load.toFixed(1)} / ${CAP} m³`}
if(dirty){pos.needsUpdate=geo.attributes.color.needsUpdate=true}}
const c=foot?person.position:veh?veh.g.position:ex.position;
if(cam.mode==3){const o=veh?veh.g:turret,[a,y]=veh?veh.eye:[.15,2.08],z=veh?0:-.7,p=(veh?.2:.38)+cam.pitch,w=cam.yaw+cam.look;o.updateMatrixWorld(true);o.localToWorld(camera.position.set(a,y,z));
camera.lookAt(o.localToWorld(v3.set(a+Math.cos(w)*Math.cos(p)*5,y-Math.sin(p)*5,z+Math.sin(w)*Math.cos(p)*5)))}
else{const yaw=(veh?veh.h:st.h)+cam.yaw,r=Math.cos(cam.pitch)*cam.d;camera.position.set(c.x-Math.cos(yaw)*r,c.y+1.5+Math.sin(cam.pitch)*cam.d,c.z+Math.sin(yaw)*r);camera.lookAt(c.x,c.y+1.5,c.z)}
sun.position.set(c.x+15,25,c.z+10);sun.target.position.copy(c);R.render(scene,camera)}
/* === DUNIA LUAS === */
let scrape=()=>{},scrapeFix=()=>{},jack=0,sweep=false,mis=false,misHud=()=>{},scrubFix=()=>{},on=false,veh=null,steerMode=false,gear=1,steer=0;
function dm(){return !foot&&((veh&&veh.type=='Lori')||steerMode)}
function pilot(d,t,v){d=held.has('brk')?0:clamp(d+(held.has('gas')?gear:0),-1,1);return[d,clamp(t-steer,-1,1)*clamp(v/1.5,-1,1)]}
function hud(){const d=dm(),show=(q,on)=>$(q).hidden=!on;for(const q of ['#wheel','#gas','#brk','#gear'])show(q,d);for(const q of ['#joyL','#joyR','#drive'])show(q,!d);
show('[data-ui=mode]',!foot&&!(veh&&veh.type=='Lori'));$('[data-ui=mode]').textContent=steerMode?'Stick':'Stereng';$('#gear').textContent=gear>0?'Gear D':'Gear R'}
{const w=$('#wheel');let id=null,last=0,turned=0;const ang=e=>{const r=w.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)};
const end=()=>{id=null;turned=steer=0;w.style.transform=''};w.onpointerdown=e=>{id=e.pointerId;w.setPointerCapture(id);last=ang(e)};
w.onpointermove=e=>{if(e.pointerId!==id)return;const a=ang(e);let d=a-last;d=Math.atan2(Math.sin(d),Math.cos(d));last=a;turned=clamp(turned+d,-2.1,2.1);steer=turned/2.1;w.style.transform=`rotate(${turned}rad)`};
w.onpointerup=w.onpointercancel=end}
const free=(x,z)=>x>-56&&x<56&&z>-28&&z<94&&!(x>6&&x<24&&!(z>55.5&&z<60.5));
for(const [x,z,w,d] of [[0,105,120,30],[-45,30,30,120],[45,30,30,120],[0,-45,120,30]]){const p=mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),std(0x7d8f45,0,1),scene,x,0,z);p.castShadow=false}
/* gudang */
for(const x of [-40,-27,-14,-1,8])for(const z of [34,46])box(.3,5,.3,steel,scene,x,2.5,z);
box(50,.25,14,std(0x9a3b2c,.3,.6),scene,-16,5.1,40);
/* kampung */
const wood=std(0x9b6a3c,0,.9),roof=std(0x7a2e22,.1,.8);
for(let i=0;i<12;i++){const g=group(scene,[-48,-29,-10,28,40,52][i%6],0,i<6?70:49+(i%6<3?36:34));if(i>=6)g.position.z=84;
for(const x of [-2,2])for(const z of [-1.5,1.5])box(.2,1,.2,wood,g,x,.5,z);
box(5,2.2,4,std([0xd9b37a,0x8ab5a0,0xc9d4e0][i%3],0,.9),g,0,2.1,0);mesh(new T.ConeGeometry(4,1.8,4),roof,g,0,4.1,0).rotation.y=Math.PI/4;box(.8,1.5,.1,wood,g,0,1.75,-2.02)}
/* jalan tar */
const tiles=[];for(let x=-54;x<=54;x+=1.5)for(let z=55.75;z<61;z+=1.5)tiles.push({x,z,s:0});
const road=new T.InstancedMesh(new T.BoxGeometry(1.5,.08,1.5),std(0xffffff,0,.9),tiles.length);road.receiveShadow=true;road.frustumCulled=false;scene.add(road);
const RC=[0x3a3c3e,0x8a7560,0x08090a,0x2a2d31],tc=new T.Color();
function tile(i,s){const t=tiles[i];t.s=s;dummy.position.set(t.x,s==1?.005:.04,t.z);dummy.scale.setScalar(1);dummy.updateMatrix();road.setMatrixAt(i,dummy.matrix);road.setColorAt(i,tc.setHex(RC[s]));road.instanceMatrix.needsUpdate=true;if(road.instanceColor)road.instanceColor.needsUpdate=true}
tiles.forEach((t,i)=>tile(i,0));
/* kenderaan */
const wheel=(g,x,z,r,w=.5)=>{cyl(r,w,dark,g,x,r,z).rotation.x=Math.PI/2};
function make(type,x,z,color){const g=group(scene,x,0,z),m=std(color,.3,.5),B=(w,h,d,a,b,c,mt=m,p=g)=>box(w,h,d,mt,p,a,b,c);
const v={type,g,x,z,h:-Math.PI/2,v:0,tar:0,load:0};g.rotation.y=v.h;
const cab=(a,y=2.1)=>{B(1.3,1.3,1.6,a,y,0,glass);B(1.5,.12,1.8,a,y+.72,0)};
if(type=='Jentolak'){for(const s of [-1,1])B(3.2,.8,.6,0,.4,s*1,dark);B(2.8,.8,1.5,0,1.1,0);cab(-.6);B(.25,1.1,3.2,2.1,.65,0,steel)}
if(type=='Pengiling'){cyl(.9,2.2,steel,g,1.3,.9,0).rotation.x=Math.PI/2;wheel(g,-1.2,-.9,.75);wheel(g,-1.2,.9,.75);B(2.8,.7,1.6,0,1.55,0);cab(-.6,2.5)}
if(type=='Mesin tar'){for(const s of [-1,1])B(2.8,.6,.45,0,.3,s,dark);B(2.2,.9,2.1,.2,1.05,0);B(1.3,.7,2.5,1.9,1.1,0,dark);B(.4,.3,3,-1.6,.3,0,steel);cab(-.6)}
if(type=='Kikis tar'){for(const s of [-1,1])for(const a of [-1.5,1.5])B(1,.55,.45,a,.3,s,dark);B(4,1,1.9,0,1.15,0);cyl(.45,2,steel,g,0,.5,0).rotation.x=Math.PI/2;const c=B(2.6,.2,.8,2.9,2,0,dark);c.rotation.z=.35;cab(-1,2.4)}
if(type=='Backhoe'){wheel(g,1.3,-1,.55);wheel(g,1.3,1,.55);wheel(g,-.9,-1,.9);wheel(g,-.9,1,.9);B(3,.7,1.4,.2,1.2,0);cab(-.3,2.2);B(.8,.6,2,2.6,.6,0,steel);
v.part=group(g,-1.6,1.4,0);B(2,.25,.3,-1,0,0,m,v.part);B(.6,.6,.7,-2,-.3,0,steel,v.part)}
if(type=='Lori'){for(const a of [-1.8,-.6,1.8])for(const s of [-1,1])wheel(g,a,s,.6);B(5.4,.3,1.6,0,.9,0,dark);B(1.5,1.6,2.2,2,1.9,0);B(.05,.6,1.8,2.77,2.2,0,glass);
v.part=group(g,-2.6,1.2,0);B(3.6,.15,2.3,1.8,0,0,steel,v.part);for(const s of [-1,1])B(3.6,.8,.1,1.8,.4,s*1.15,m,v.part);v.heap=mesh(new T.ConeGeometry(1,.9,10),std(0x222222,0,1),v.part,1.8,.5,0);v.heap.visible=false}
return v}
const fleet=['Jentolak','Pengiling','Mesin tar','Kikis tar','Backhoe','Lori'].map((t,i)=>make(t,-27+i*6.4,40,[0xf2b705,0xe8622a,0xf2b705,0xe0a010,0xf2b705,0x2868a8][i]));
const helper=make('Lori',20,30,0xc0392b);
/* varian excavator */
const VAR=[{n:'Excavator lengan panjang',c:0xf2b705,sc:1,long:true},{n:'Excavator biasa',c:0xe8622a,sc:1,long:false},{n:'Excavator mini',c:0x2e9e5b,sc:.65,long:false}];
let cur=VAR[0];
function park(vr,x,z,h){man.visible=false;const g=ex.clone(true),m=std(vr.c,.35,.45);g.traverse(o=>{if(o.material===paint)o.material=m});scene.add(g);return{vr,g,x,z,h}}
function applyVar(vr){cur=vr;paint.color.setHex(vr.c);ex.scale.setScalar(vr.sc);long=vr.long;setArm()}
const parked=[];for(const [i,x] of [[1,-39],[2,-33]]){applyVar(VAR[i]);move(1);const p=park(VAR[i],x,40,-Math.PI/2);p.g.position.set(x,0,40);p.g.rotation.set(0,p.h,0);parked.push(p)}
applyVar(VAR[0]);st.x=-45;st.z=40;st.h=-Math.PI/2;move(1);
/* NPC */
const npc=[...Array(14)].map((_,i)=>{const g=person.clone(true);g.visible=true;scene.add(g);return{g,x:-52+i*7.6,z:[55.6,60.4,56.6][i%3],d:i%2?1:-1,sp:1+i%3*.3}});
/* naik / turun */
const near=o=>Math.hypot(person.position.x-o.x,person.position.z-o.z);
function label(){$('[data-ui=exit]').textContent=foot?'Naik':'Keluar';const a={'Mesin tar':'Turap tar','Kikis tar':'Kikis','Pengiling':'Gelek','Jentolak':'Tolak','Backhoe':'Korek','Lori':'Jungkit'}[veh&&veh.type]||(!foot&&'Ratakan'),b=$('[data-a=act]');b.hidden=!a;b.textContent=a||'';hud()}
function ride(){clearInput();steerMode=false;gear=1;foot=false;person.visible=false;camSet(0);label()}
UI.exit=()=>{const p=person.position;
clearInput();if(!foot){steerMode=false;const o=veh||st;p.x=o.x-Math.sin(o.h)*3;p.z=o.z-Math.cos(o.h)*3;foot=true;veh=null;person.visible=true;camSet(0);cam.d=9;label();return}
const list=[{o:st,d:near(st)},...parked.map(o=>({o,d:near(o),p:1})),...fleet.map(o=>({o,d:near(o),f:1}))].sort((a,b)=>a.d-b.d)[0];
if(list.d>5){$('#obj').textContent='Dekati kenderaan dulu';return}
if(list.f)veh=list.o;else if(list.p){const s=list.o,old=park(cur,st.x,st.z,st.h);old.g.position.copy(ex.position);parked[parked.indexOf(s)]=old;scene.remove(s.g);st.x=s.x;st.z=s.z;st.h=s.h;applyVar(s.vr)}
ride()};
function seat(o){o.g.position.set(o.x,heightAt(o.x,o.z),o.z);o.g.rotation.y=o.h}
function world(dt){
for(const n of npc){if(![st,...fleet,...parked].some(o=>Math.hypot(o.x-n.x-n.d*1.5,o.z-n.z)<2.3))n.x+=n.d*n.sp*dt;if(Math.abs(n.x)>54)n.d=-Math.sign(n.x);n.g.position.set(n.x,0,n.z);n.g.rotation.y=n.d>0?0:Math.PI;n.walk=(n.walk||0)+dt*6*n.sp;for(let i=0;i<4;i++)n.g.children[3+i].rotation.z=Math.sin(n.walk)*(i==1||i==2?-.5:.5)}
const o=veh;if(!o){helper.g.visible=false;return}
let drive=clamp(axis('fw','bk')-JL.y,-1,1),turn=clamp(axis('tl','tr')-JL.x,-1,1),act=held.has('act')||Math.abs(JR.y)>.3,top=o.type=='Lori'?9:o.type=='Kikis tar'||o.type=='Mesin tar'?2.5:4.5;
if(dm())[drive,turn]=pilot(drive,turn,o.v);o.v+=(drive*top-o.v)*Math.min(1,dt*(dm()&&!drive?.8:3));if(held.has('brk'))o.v*=Math.max(0,1-dt*8);o.h+=turn*dt*.9;const c=Math.cos(o.h),s=Math.sin(o.h),x=o.x+c*o.v*dt,z=o.z-s*o.v*dt;if(free(x,z)&&!bump(o.x,o.z,x,z,o.type=='Lori'?2.2:1.8,o)){o.x=x;o.z=z}else o.v=0;seat(o);
const at=f=>[o.x+c*f,o.z-s*f];let info=o.type;
if(act){effort=1;
if(o.type=='Jentolak'){let vol=0;const [a,b]=at(2.3);each(a,b,1.5,n=>{const h=pos.getY(n),d=Math.min(Math.max(0,h),dt*2);if(d){setH(n,h-d);vol+=d}});if(vol){const l=[];each(...at(4.4),1,n=>l.push(n));for(const n of l)setH(n,pos.getY(n)+vol/l.length)}}
if(o.type=='Pengiling')each(...at(1.3),1.3,n=>{const h=pos.getY(n);if(Math.abs(h)<.6)setH(n,h*(1-Math.min(1,dt*4)))});
if(o.type=='Backhoe'){each(...at(-4.5),.8,n=>setH(n,Math.max(-1.5,pos.getY(n)-dt)))}
tiles.forEach((t,i)=>{const [a,b]=at(o.type=='Mesin tar'?-1.8:o.type=='Pengiling'?1.3:0);if(Math.hypot(t.x-a,t.z-b)>1.7)return;
if(o.type=='Kikis tar'&&t.s!=1){tile(i,1);helper.load=Math.min(1,helper.load+.006)}
if(o.type=='Mesin tar'&&t.s==1&&o.tar>0){tile(i,2);o.tar=Math.max(0,o.tar-.008)}
if(o.type=='Pengiling'&&t.s==2)tile(i,3)})}
if(o.part)o.part.rotation.z+=((act?(o.type=='Lori'?.8:1):0)-o.part.rotation.z)*Math.min(1,dt*2);
if(Math.hypot(o.x-45,o.z-42)<9&&(o.type=='Mesin tar'||o.type=='Lori')){o.tar=1;info+=' · tar diisi'}
if(o.type=='Mesin tar')info+=` · tar ${Math.round(o.tar*100)}%`;
if(o.type=='Lori'){haul(o,act,dt);if(act)o.tar=Math.max(0,o.tar-dt*.3);info+=` · tanah ${o.soil.toFixed(1)}/10 m³`}
o.steer.rotation.x=turn*1.6;
helper.g.visible=o.type=='Kikis tar';if(helper.g.visible){[helper.x,helper.z]=at(6.6);helper.h=o.h;seat(helper);helper.heap.visible=helper.load>0;helper.heap.scale.setScalar(.3+helper.load)}
$('#obj').textContent=info}
/* perlanggaran */
const solid=[];
for(let i=0;i<12;i++)solid.push({x:[-48,-29,-10,28,40,52][i%6],z:i<6?70:84,hx:2.6,hz:2.1,r:0});
for(const x of [-40,-27,-14,-1,8])for(const z of [34,46])solid.push({x,z,r:.3});

function bump(ox,oz,nx,nz,r,self){if(!started)return false;const d=(o,x,z)=>Math.hypot(Math.max(Math.abs(x-o.x)-(o.hx||0),0),Math.max(Math.abs(z-o.z)-(o.hz||0),0));
const list=[...solid,...fleet.map(o=>({o,x:o.x,z:o.z,r:o.type=='Lori'?2.2:1.8})),...parked.map(o=>({x:o.x,z:o.z,r:1.8*o.vr.sc})),{o:st,x:st.x,z:st.z,r:1.8*cur.sc},...npc.map(n=>({o:n,x:n.x,z:n.z,r:.35}))];
return list.some(o=>{if(self&&o.o===self)return false;const a=d(o,nx,nz);return a<r+o.r&&a<d(o,ox,oz)-1e-6})}
/* butiran model */
const tarM=std(0x222222,0,1),blk=std(0x151515,.2,.7),beacon=new T.MeshStandardMaterial({color:0xff8800,emissive:0x994400});
const EYE={'Jentolak':[-.6,2.3],'Pengiling':[-.6,2.7],'Mesin tar':[-.6,2.3],'Kikis tar':[-1,2.6],'Backhoe':[-.3,2.4],'Lori':[2.1,2.4]};
for(const v of [...fleet,helper]){const [a,y]=v.eye=EYE[v.type],g=v.g,lori=v.type=='Lori',f=lori?2.8:a+.7;
for(const z of [-.65,.65]){box(.08,.18,.25,lamp,g,f,lori?1.4:y-.55,z);box(.08,1.2,.08,blk,g,a-.62,y-.1,z*1.2);box(.08,1.2,.08,blk,g,a+.62,y-.1,z*1.2);box(.06,.3,.18,blk,g,a+.7,y,z*1.6)}
cyl(.09,1.1,blk,g,lori?1:a-.9,y,.75);cyl(.1,.14,beacon,g,a,y+.85,0);
box(.2,.25,1.5,blk,g,a+.75,y-.75,0);v.steer=group(g,a+.55,y-.5,0);mesh(new T.TorusGeometry(.26,.035,8,20),blk,v.steer).rotation.y=Math.PI/2;box(.04,.04,.5,blk,v.steer,0,0,0)}
/* backhoe ikut gambar rujukan, 1 unit = 1 m */
{const v=fleet[4],g=v.g,yel=std(0xf0b000,.35,.45),steerW=v.steer;g.clear();
const B=(w,h,d,x,y,z,m=yel,p=g)=>box(w,h,d,m,p,x,y,z);
const shape=(p,pts,w,z=0,m=yel)=>mesh(new T.ExtrudeGeometry(new T.Shape(pts.map(a=>new T.Vector2(...a))),{depth:w,bevelEnabled:false}),m,p,0,0,z-w/2);
const rod=(p,a,b,z,r,m=chrome)=>{const dx=b[0]-a[0],dy=b[1]-a[1],o=cyl(r,Math.hypot(dx,dy),m,p,(a[0]+b[0])/2,(a[1]+b[1])/2,z);o.rotation.z=Math.atan2(-dx,dy)};
for(const [x,r,w] of [[-1.1,.78,.46],[1.15,.52,.34]])for(const s of [-1,1]){const q=group(g,x,r,s*.95);
cyl(r-.05,w,blk,q,0,0,0).rotation.x=Math.PI/2;cyl(r*.55,w+.04,yel,q,0,0,0).rotation.x=Math.PI/2;cyl(r*.16,w+.12,dark,q,0,0,0).rotation.x=Math.PI/2;
for(let i=0;i<16;i++){const a=i*Math.PI/8;B(.11,.09,w,Math.cos(a)*(r-.05),Math.sin(a)*(r-.05),0,blk,q).rotation.z=a+Math.PI/2}}
B(3.7,.4,1.1,-.15,.82,0,dark);B(.8,.45,1.4,-.1,.78,0,blk);
shape(g,[[.35,1],[1.95,1],[1.9,1.55],[.35,1.8]],1);for(let i=0;i<5;i++)B(.03,.05,.7,1.94,1.12+i*.08,0,blk);
for(const s of [-1,1]){shape(g,[[-1.95,1.35],[-1.75,1.68],[-.55,1.68],[-.35,1.2],[-.5,1.15],[-.72,1.5],[-1.5,1.5]],.5,s*.95);
for(const x of [-1.3,.3])B(.09,1.5,.09,x,2.15,s*.7,blk);B(1.55,1.35,.02,-.5,2.15,s*.71,glass)}
for(const x of [-1.31,.31])B(.02,1.35,1.36,x,2.15,0,glass);
B(1.75,.12,1.6,-.5,2.93,0,blk);B(1.6,.08,1.45,-.5,3.02,0);B(1.6,.3,1.4,-.5,1.3,0,dark);B(.45,.55,.5,-.75,1.7,0,blk);
cyl(.07,1.3,blk,g,.5,2.35,.55);cyl(.09,.12,beacon,g,-.5,3.12,0);
for(const s of [-1,1]){for(const z of [s*.5]){B(.06,.14,.2,.34,2.95,z,lamp);B(.06,.12,.18,1.96,1.4,z,lamp)}
/* lengan loader depan */
shape(g,[[.05,1.75],[.35,1.95],[1.7,1.55],[3,.7],[2.85,.45],[1.6,1.28],[.3,1.55]],.14,s*.68);
rod(g,[.7,1.05],[1.7,1.4],s*.68,.06);
/* kaki penstabil */
shape(g,[[-2.05,1],[-1.8,1],[-1.85,.12],[-2.05,.12]],.2,s*1.2);B(.3,.3,.75,-1.95,.95,s*.8);B(.55,.09,.42,-1.97,.05,s*1.2)}
shape(g,[[2.9,1],[3.25,.95],[3.95,.08],[3,.08],[2.8,.45]],2.3,0,blk);
B(.3,1.1,1.5,-1.95,1.05,0,dark);B(.3,.9,.35,-2.15,1.15,0);
/* lengan korek belakang */
const p=v.part=group(g,-2.2,1.35,0);
shape(p,[[.15,-.1],[-.55,1.1],[-.75,1.95],[-1.15,2.25],[-1.05,1.8],[-.85,1],[-.25,-.15]],.3);
shape(p,[[-.9,2.3],[-1.1,2],[-2.45,1.62],[-2.5,1.82],[-1.15,2.42]],.22);
for(const [x,y] of [[0,0],[-1.05,2.15],[-2.45,1.72]])cyl(.11,.4,dark,p,x,y,0).rotation.x=Math.PI/2;
rod(p,[-.05,.35],[-.7,1.7],.22,.055);rod(p,[-.75,2.25],[-1.7,2.15],0,.055);rod(p,[-1.5,2.1],[-2.35,1.95],.15,.045);
shape(p,[[-2.3,1.85],[-2.75,1.85],[-3.05,1.45],[-2.9,.95],[-2.3,1.2]],.75,0,blk);
for(let i=0;i<4;i++)B(.07,.22,.09,-2.92,.9,-.27+i*.18,chrome,p);
g.add(steerW);steerW.position.set(.12,1.95,0)}
for(const s of solid.slice(0,12)){const g=group(scene,s.x,0,s.z);
for(const x of [-1.5,1.5]){box(1,.8,.08,glass,g,x,2.3,-2.04);box(1.15,.1,.14,wood,g,x,1.85,-2.06)}
for(let k=0;k<4;k++)box(1.2,.25,.35,wood,g,0,.12+k*.25,-3.2+k*.35);
cyl(.16,4.5,wood,g,3.8,2.25,1);for(let k=0;k<6;k++){const l=group(g,3.8,4.5,1);l.rotation.y=k*1.05;box(2,.06,.45,std(0x2f7a34),l,.9,-.2,0).rotation.z=-.3}}
/* lori angkut tanah */
function catchSoil(p,q){for(const v of fleet){if(v.type!='Lori')continue;v.g.updateMatrixWorld(true);const l=v.g.worldToLocal(p.clone());
if(l.x>-2.7&&l.x<1.1&&Math.abs(l.z)<1.3&&l.y>1&&(v.soil||0)<10){v.soil=(v.soil||0)+q;v.heap.visible=true;v.heap.material=dirt;return true}}return false}
function haul(o,act,dt){o.soil=o.soil||0;if(act&&o.soil>0){const x=o.x-Math.cos(o.h)*3.8,z=o.z+Math.sin(o.h)*3.8;
if(Math.abs(x)<29&&Math.abs(z)<29){const q=Math.min(o.soil,dt*2),l=[];o.soil-=q;each(x,z,1.4,n=>l.push(n));for(const n of l)setH(n,pos.getY(n)+q/l.length/(CELL*CELL))}}
o.heap.visible=o.soil>.05||o.tar>0&&!act;o.heap.material=o.soil>.05?dirt:tarM;o.heap.scale.setScalar(.6+Math.min(1,o.soil/10))}
foot=true;camSet(0);person.visible=true;person.position.set(-22,0,30);cam.d=16;cam.yaw=0;st.h=-Math.PI/2;label();cam.yaw=0;
/* === KAMPUNG & SUNGAI === */
for(const v of [...fleet,helper,...parked])scene.remove(v.g);fleet.length=parked.length=0;
const rnd=(a,b)=>a+Math.random()*(b-a),inRiver=x=>x>8&&x<22;
/* jambatan */
box(15,.3,6.4,std(0x8d8a82,0,.9),scene,15,-.18,58);
for(const x of [11,15,19])for(const z of [55.6,60.4])cyl(.35,3,rock,scene,x,-1.7,z);
for(const z of [54.9,61.1]){box(15,.12,.15,paint,scene,15,1,z);for(let x=8;x<=22;x+=2)box(.14,1,.14,rock,scene,x,.5,z)}
/* sampah dan rumput dalam sungai */
const junk=[0xe8e8e8,0x2277cc,0xcc3333,0x4c7a25,0x4c7a25,0x6b4a2b].map(c=>std(c,.1,.8));let got=0;
const debris=[...Array(60)].map((_,i)=>{const k=i%6,m=mesh(k==3||k==4?new T.ConeGeometry(.3,.5,5):k==5?new T.CylinderGeometry(.09,.09,1.3,6):new T.BoxGeometry(.25,.18,.4),junk[k],scene,rnd(9,21),-.4,i<40?rnd(-18,22):rnd(25,75));m.rotation.set(0,rnd(0,6),k==5?1.57:0);return{m,held:false,done:false}});
/* pokok penghalang */
const leaf=std(0x2f6b32),trunk=std(0x5b3a22);
const fall=[[3,14],[-4,24],[2,34],[-6,45],[0,52],[-14,58],[4,58],[27,58],[-2,-14],[5,-22]].map(([x,z])=>{const g=group(scene,x,0,z);cyl(.25,2.4,trunk,g,0,1.2,0);mesh(new T.ConeGeometry(1.4,2.8,8),leaf,g,0,3.4,0);return{g,x,z,t:0,dir:0}});
/* suasana kampung: pisang, ayam, pagar buluh */
const pisang=std(0x5fa032,0,.8);
for(let i=0;i<24;i++){const x=-52+i*4.4,z=i%2?64.5:77;if(x>4&&x<26)continue;const g=group(scene,x,0,z);cyl(.12,1.6,std(0x8a9a4a),g,0,.8,0);for(let k=0;k<5;k++){const l=group(g,0,1.6,0);l.rotation.y=k*1.26;box(1.3,.04,.4,pisang,l,.6,.15,0).rotation.z=.35}}
for(let x=-55;x<5;x+=1.6){box(.1,.8,.1,wood,scene,x,.4,62.5);box(1.6,.08,.06,wood,scene,x+.8,.6,62.5)}
const hen=std(0xf2ead8),comb=std(0xcc2222);
const ayam=[...Array(10)].map((_,i)=>{const g=group(scene,rnd(-45,0),0,rnd(64,68));box(.4,.28,.26,i%2?hen:wood,g,0,.3,0);box(.16,.2,.14,i%2?hen:wood,g,.24,.5,0);box(.08,.07,.04,comb,g,.24,.64,0);return{g,h:rnd(0,6),t:0}});
sun.color.setHex(0xffe2b0);
/* riak air */
const rings=[...Array(14)].map(()=>{const m=new T.Mesh(new T.RingGeometry(.35,.5,20).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xd8c8a8,transparent:true,opacity:0,depthWrite:false}));scene.add(m);return{m,a:0}});let ri=0,rt=0,lastB=new T.Vector3();
/* enjin */

UI.eng=()=>{if(foot)return;audioStart();on=!on;if(on&&au){let n=0;const id=setInterval(()=>{thud(.5);if(++n>5)clearInterval(id)},140)}label()};
const bp=new T.Vector3();
function kg(dt){bucket.localToWorld(bp.set(.8,.4,0));const pouring=Math.cos(st.b+st.s+st.k)>.35;
for(const d of debris){if(d.held){if(pouring){d.held=false;scene.add(d.m);d.m.position.set(bp.x+rnd(-1,1),0,bp.z+rnd(-1,1));d.m.position.y=d.grass?heightAt(d.m.position.x,d.m.position.z):inRiver(d.m.position.x)?-.4:heightAt(d.m.position.x,d.m.position.z)+.15;if(d.grass)d.m.rotation.set(0,rnd(0,6),inRiver(d.m.position.x)?0:1.35);if(!inRiver(d.m.position.x)&&!d.done){d.done=true;got++}}}
else if(on&&!pouring&&bp.y<(d.grass?.5:.2)&&Math.hypot(d.m.position.x-bp.x,d.m.position.z-bp.z)<1.6){d.held=true;bucket.add(d.m);d.m.position.set(rnd(.3,1),.4,rnd(-.5,.5));if(d.grass)d.m.rotation.set(rnd(-.4,.4),rnd(0,6),rnd(1.6,2.6))}}
for(const f of fall){if(!f.t&&on&&(Math.hypot(st.x-f.x,st.z-f.z)<2.8&&Math.abs(st.v)>.3||bp.y<4&&Math.hypot(bp.x-f.x,bp.z-f.z)<1.3&&arm>.2)){f.t=.01;f.dir=Math.atan2(f.z-st.z,f.x-st.x);thud(.8)}
if(f.t&&f.t<1){f.t=Math.min(1,f.t+dt*(.2+f.t*1.5));f.g.rotation.set(Math.sin(f.dir)*f.t*1.5,0,-Math.cos(f.dir)*f.t*1.5)}}
const wetB=inRiver(bp.x)&&bp.y<-.2&&!(bp.z>55&&bp.z<61);
if(wetB&&(rt-=dt)<0&&(lastB.distanceTo(bp)>.01||arm>.1)){rt=.12;const r=rings[ri++%14];r.a=1;r.m.position.set(bp.x+rnd(-.5,.5),-.42,bp.z+rnd(-.5,.5));const d=drops[di++%40];d.position.set(bp.x+rnd(-.6,.6),-.1,bp.z+rnd(-.6,.6));d.userData.v=rnd(1,3)}
lastB.copy(bp);for(const r of rings){r.a=Math.max(0,r.a-dt*.8);r.m.material.opacity=r.a*.7;r.m.scale.setScalar(1+(1-r.a)*3)}
if(!foot&&on&&(held.has('act')||sweep&&load<.05&&bp.y-heightAt(bp.x,bp.z)<.35)&&bp.y-heightAt(bp.x,bp.z)<1.5){const l=[];let sum=0;each(bp.x,bp.z,2,n=>{l.push(n);sum+=pos.getY(n)});for(const n of l)setH(n,pos.getY(n)+(sum/l.length-pos.getY(n))*Math.min(1,dt*3))}
for(const a of ayam){if((a.t-=dt)<0){a.t=rnd(1,4);a.h=rnd(0,6)}if(a.t>.8){const p=a.g.position;p.x=clamp(p.x+Math.cos(a.h)*dt*.6,-50,3);p.z=clamp(p.z-Math.sin(a.h)*dt*.6,63.5,69);a.g.rotation.y=a.h}}
if(au&&Math.random()<dt*.35){const t=au.currentTime,g=snd.gain(.04),o=au.createOscillator();g.gain.setValueAtTime(.04,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.frequency.setValueAtTime(rnd(2200,3200),t);o.frequency.exponentialRampToValueAtTime(rnd(3400,4600),t+.15);o.connect(g);o.start(t);o.stop(t+.2)}}
/* bucket penapis ikut gambar rujukan */
{for(const o of [...bucket.children])if(o!==soil)bucket.remove(o);
const gm=std(0x80868d,.7,.45),pl=(pts,w,z)=>mesh(new T.ExtrudeGeometry(new T.Shape(pts.map(a=>new T.Vector2(...a))),{depth:w,bevelEnabled:false}),gm,bucket,0,0,z-w/2);
for(const s of [-1,1]){pl([[0,0],[0,.55],[.4,.82],[1.2,.05]],.07,s*.7);pl([[.02,0],[.06,.52],[.26,.52],[.3,0]],.08,s*.17)}
for(let i=0;i<9;i++)pl([[0,.25],[0,.55],[.4,.82],[.92,.34],[.86,.29],[.4,.72],[.09,.5],[.09,.25]],.045,-.58+i*.145);
pl([[0,0],[0,.3],[.09,.3],[.09,0]],1.4,0);pl([[.86,.38],[1.22,.05],[1.18,-.01],[.82,.31]],1.4,0);
for(const [x,y] of [[.2,.72],[.62,.62]])box(.07,.07,1.4,gm,bucket,x,y,0);
for(const y of [.02,.45])cyl(.08,.5,dark,bucket,.15,y,0).rotation.x=Math.PI/2;
for(let i=0;i<6;i++){const z=-.6+i*.24;box(.16,.1,.13,gm,bucket,1.22,.03,z);mesh(new T.ConeGeometry(.065,.3,4),chrome,bucket,1.43,.02,z).rotation.z=-Math.PI/2}}
/* rupa ikut gambar: ladang sawit, tanah merah, cat lusuh, besi karat */
{const cv=(s,fn,rep=1)=>{const c=document.createElement('canvas');c.width=c.height=s;fn(c.getContext('2d'));const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);return t};
const blot=(g,n,col,r,w=256)=>{g.fillStyle=col;for(let i=0;i<n;i++){g.beginPath();g.arc(rnd(0,w),rnd(0,w),rnd(.5,r),0,7);g.fill()}};
ground.material.map=ground.material.bumpMap=cv(256,g=>{g.fillStyle='#d8d2cc';g.fillRect(0,0,256,256);blot(g,2500,'rgba(0,0,0,.22)',2.5);blot(g,900,'rgba(255,255,255,.35)',2);
for(let i=0;i<160;i++){g.strokeStyle=i%2?'rgba(70,40,20,.7)':'rgba(240,205,150,.7)';g.lineWidth=rnd(.6,2);const x=rnd(0,256),y=rnd(0,256);g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd(-14,14),y+rnd(-14,14));g.stroke()}},14);
ground.material.bumpScale=.14;ground.material.needsUpdate=true;
paint.map=cv(256,g=>{g.fillStyle='#22b5a8';g.fillRect(0,0,256,256);blot(g,40,'rgba(120,70,30,.35)',7);blot(g,500,'rgba(0,0,0,.12)',2);blot(g,250,'rgba(255,255,255,.15)',2)});paint.color.setHex(0xffffff);paint.needsUpdate=true;
const karat=std(0xffffff,.6,.75,cv(128,g=>{g.fillStyle='#6a4630';g.fillRect(0,0,128,128);blot(g,300,'rgba(150,85,40,.6)',5,128);blot(g,300,'rgba(30,20,15,.5)',3,128);blot(g,80,'rgba(170,165,155,.4)',2,128)}));
for(const {l} of links)l.material=karat;bucket.traverse(o=>{if(o.isMesh&&o!==soil&&o.material!==chrome)o.material=karat});
/* pelepah sawit */
const daun=cv(256,g=>{g.strokeStyle='#5d7a25';g.lineWidth=7;g.beginPath();g.moveTo(0,128);g.lineTo(250,128);g.stroke();g.lineWidth=5;for(let x=8;x<245;x+=8)for(const s of [-1,1]){g.strokeStyle=x%16?'#3f7a24':'#5c9433';g.beginPath();g.moveTo(x,128);g.lineTo(x+34,128+s*(118-x*.3));g.stroke()}});
const fg=new T.PlaneGeometry(4.5,1.8,8,1);fg.translate(2.25,0,0);fg.rotateX(-Math.PI/2);const fp=fg.attributes.position;for(let i=0;i<fp.count;i++){const x=fp.getX(i);fp.setY(i,x*.75-x*x*.2)}fg.computeVertexNormals();
const sawit=[];for(let z=-24;z<=88;z+=7)if(z<50||z>66){sawit.push([rnd(25,27),z],[rnd(32,36),z+3])}for(let z=-24;z<=24;z+=8)sawit.push([-30,z]);
const inst=(geo,m,n)=>{const im=new T.InstancedMesh(geo,m,n);im.frustumCulled=false;scene.add(im);return im};
const batang=inst(new T.CylinderGeometry(.28,.45,3.6,9),std(0x6b5a3a,0,1,karat.map),sawit.length),fr=inst(fg,new T.MeshStandardMaterial({map:daun,alphaTest:.4,side:T.DoubleSide,roughness:.9}),sawit.length*14);
const set=(im,i,x,y,z,ry=0,rz=0,k=1)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,ry,rz);dummy.scale.setScalar(k);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix)};
sawit.forEach(([x,z],i)=>{set(batang,i,x,1.8,z);for(let k=0;k<14;k++)set(fr,i*14+k,x,3.6+(k%3)*.25,z,k*2.4,(k%3-1)*.35,rnd(.8,1.15))});
/* rumput dan ranting di tebing */
const tebing=n=>[...Array(n)].map((_,i)=>({x:i%3==0?rnd(22.2,24.5):rnd(3,7.8),z:rnd(-22,50),r:rnd(0,6),k:rnd(.6,1.4)}));
const R1=tebing(350),T1=tebing(220),rum=inst(new T.ConeGeometry(.1,.45,4),std(0x6fa62e,0,1),350),rant=inst(new T.BoxGeometry(.7,.05,.06),std(0x7a4a28,0,1),220);
scrubFix=()=>{for(const [im,L,h] of [[rum,R1,.18],[rant,T1,.04]]){L.forEach((p,i)=>{const y=heightAt(p.x,p.z);set(im,i,p.x,y+h,p.z,p.r,0,y>-.15&&y<.2?p.k:0)});im.instanceMatrix.needsUpdate=true}dummy.rotation.set(0,0,0)};scrubFix()
}
/* bekas kerukan */
{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
for(let i=0;i<6;i++){const y=12+i*20;g.fillStyle='rgba(25,12,4,.75)';g.fillRect(6,y,116,7);g.fillStyle='rgba(225,165,95,.6)';g.fillRect(10,y+7,108,4)}
const N2=160,im=new T.InstancedMesh(new T.PlaneGeometry(1.1,2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),N2),L=[];im.frustumCulled=false;scene.add(im);
const nv=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);let n=0,lx=0,lz=0;
const put2=(i,k)=>{const m=L[i];dummy.position.set(m.x,m.y,m.z);dummy.quaternion.copy(m.q);dummy.scale.setScalar(k);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);dummy.rotation.set(0,0,0);im.instanceMatrix.needsUpdate=true};
for(let i=0;i<N2;i++){L[i]={x:0,y:-30,z:0,q:new T.Quaternion()};put2(i,0)}
scrape=p=>{if(Math.hypot(p.x-lx,p.z-lz)<.45)return;lx=p.x;lz=p.z;const h=heightAt(p.x,p.z);nv.set(heightAt(p.x-.4,p.z)-heightAt(p.x+.4,p.z),.8,heightAt(p.x,p.z-.4)-heightAt(p.x,p.z+.4)).normalize();
const i=n++%N2,m=L[i];m.x=p.x+nv.x*.08;m.y=h+nv.y*.08;m.z=p.z+nv.z*.08;m.g=h;m.q.setFromUnitVectors(up,nv).multiply(q.setFromAxisAngle(up,st.h+st.sw));put2(i,1)};
scrapeFix=()=>L.forEach((m,i)=>{if(m.g!==undefined&&Math.abs(heightAt(m.x,m.z)-m.g)>.35){m.g=undefined;put2(i,0)}})}
/* rumput tebal dan panjang dalam sungai */
{const v=[];for(let i=0;i<22;i++){const x=rnd(-.4,.4),z=rnd(-.4,.4),h=rnd(1.2,2.2),dx=rnd(-.5,.5),dz=rnd(-.5,.5),a=rnd(0,6),wx=Math.cos(a)*.05,wz=Math.sin(a)*.05,mx=x+dx*.3,mz=z+dz*.3;
v.push(x-wx,0,z-wz,x+wx,0,z+wz,mx+wx,h*.65,mz+wz,x-wx,0,z-wz,mx+wx,h*.65,mz+wz,mx-wx,h*.65,mz-wz,mx-wx,h*.65,mz-wz,mx+wx,h*.65,mz+wz,x+dx,h,z+dz)}
const geo2=new T.BufferGeometry();geo2.setAttribute('position',new T.Float32BufferAttribute(v,3));geo2.computeVertexNormals();
const mats=[0x4d8a1f,0x6d9e2c,0x3c6e1c].map(c=>new T.MeshStandardMaterial({color:c,roughness:1,side:T.DoubleSide}));
for(let i=0;i<150;i++){const x=i%3==0?rnd(12,18):i%3==1?rnd(8.6,11.5):rnd(18.5,21.4),z=i<110?rnd(-18,20):rnd(22,50),m=mesh(geo2,mats[i%3],scene,x,heightAt(x,z),z);m.rotation.y=rnd(0,6);m.castShadow=false;debris.push({m,held:false,done:true,grass:true})}}
st.x=0;st.z=0;st.h=0;move(1);person.position.set(-4,0,5);cam.yaw=.5;label();
move(1);work(0);menu();requestAnimationFrame(loop);
})();
