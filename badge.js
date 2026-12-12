const host = document.querySelector('#credential');
const grip = host.querySelector('button');
const strap = host.querySelector('.strap');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
let anchor,w,h,size,rest,x,y,vx,vy,roll,spin,flip=0,side=0,drag,render3D;
let raf,last,visible=true,entered=false;

function resize() {
  w=host.clientWidth;
  h=host.clientHeight;
  const wide=w>=h;
  anchor=wide ? w*.30 : 0;
  host.style.transform='translateX('+anchor+'px)';
  size=Math.min(w*(wide ? .19 : .29),h*(wide ? .278 : .141),330);
  rest=wide ? h*.682 : size*1.22;
  x=vx=vy=roll=spin=0;
  y=rest;
  drag=null;
  grip.style.width=size+'px';
  grip.style.height=size*1.55+'px';
  grip.style.marginLeft=-size/2+'px';
  grip.style.marginTop=-size*.775+'px';
  wake();
}
function wake() {
  if (!raf && visible) {
    last=performance.now();
    raf=requestAnimationFrame(frame);
  }
}
function frame(now) {
  raf=0;
  let time=clamp((now-last)/1000,0,.05);
  last=now;
  // Small integration steps keep the spring stable on slower displays.
  while(time>0) {
    const dt=Math.min(time,1/120);
    time-=dt;
    if(!drag) {
      const damping=reduced.matches ? 20 : 3.65;
      vx+=(-42*x-damping*vx)*dt;
      vy+=(-85*(y-rest)-damping*vy)*dt;
      x+=vx*dt;
      y+=vy*dt;
      const limit=w/2-size*.52;
      if(x>limit-anchor || x < -limit){ x=clamp(x,-limit,limit-anchor); vx*=-.58; }
      const top=size*1.03, bottom=h-size*.85;
      if(y<top || y>bottom){ y=clamp(y,top,bottom); vy*=-.54; }
    }
    const target=clamp(Math.atan2(x,y)*.76-vx*.00016,-.86,.86);
    spin+=((target-roll)*115-10*spin)*dt;
    roll+=spin*dt;
    flip+=(side*Math.PI-flip)*(1-Math.exp(-10*dt));
  }
  if(reduced.matches){flip=side*Math.PI; roll=spin=0;}
  grip.style.transform='translate('+x+'px,'+y+'px) rotate('+-roll+'rad)';
  if(render3D) render3D();
  else {
    strap.style.width=size*.13+'px';
    strap.style.height=Math.hypot(x,y)+'px';
    strap.style.transform='translateX(-50%) rotate('+-Math.atan2(x,y)+'rad)';
  }
  const moving=Math.abs(vx)+Math.abs(vy)+Math.abs(x)+Math.abs(y-rest)+
     100*(Math.abs(spin)+Math.abs(roll)+Math.abs(flip-side*Math.PI))>.08;
  const swinging=Math.abs(spin)>.001 || Math.abs(flip-side*Math.PI)>.001;
  if(drag ? swinging : moving) raf=requestAnimationFrame(frame);
}
grip.onpointerdown=e=>{
  if(drag || !e.isPrimary || e.button!==0) return;
  grip.setPointerCapture(e.pointerId);
  entered=true;
  drag={id:e.pointerId,px:e.clientX,py:e.clientY,x,y,start:e.timeStamp,t:e.timeStamp,travel:0,dx:0,dy:0};
  vx=vy=0;
};
grip.onpointermove=e=>{
  if(!drag || drag.id!==e.pointerId) return;
  const dx=e.clientX-drag.px,dy=e.clientY-drag.py;
  drag.travel=Math.max(drag.travel,Math.hypot(dx,dy));
  if(drag.travel<5) return;
  const nx=clamp(drag.x+dx,-w/2+size*.52,w/2-size*.52-anchor);
  const ny=clamp(drag.y+dy,size*1.03,h-size*.85);
  const dt=Math.max(8,e.timeStamp-drag.t)/1000;
  drag.dx=.55*drag.dx+.45*(nx-x)/dt;
  drag.dy=.55*drag.dy+.45*(ny-y)/dt;
  drag.t=e.timeStamp;
  x=nx; y=ny;
  wake();
};
function turn() {
  side=1-side;
  grip.setAttribute('aria-pressed',String(!!side));
  wake();
}
grip.onclick=e=>{if(e.detail===0) turn();};
function release(e) {
  if(!drag || drag.id!==e.pointerId) return;
  const d=drag;
  drag=null;
  if(e.type==='pointerup' && d.travel<5) return turn();
  if(!reduced.matches && e.type==='pointerup') {
    const held=clamp((e.timeStamp-d.start)/2400,0,1);
    const flick=.48*Math.exp(-Math.max(0,e.timeStamp-d.t)/90);
    const pull=1.6+held*10;
    vx=clamp(-x*pull+d.dx*flick,-w*2,w*2);
    vy=clamp((rest-y)*pull+d.dy*flick,-h*2,h*2);
    spin=clamp(vx/size,-5,5);
  }
  wake();
}
grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=release;
new ResizeObserver(resize).observe(host);
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  if(visible) wake();
  else {cancelAnimationFrame(raf); raf=0;}
}).observe(host);
resize();

async function build() {
  const T=await import('./assets/vendor/three-r185/three.module.min.js');
  const loader=new T.TextureLoader();
  const [file,front,back]=await Promise.all([
    fetch('assets/badge/credential.bin').then(r=>r.arrayBuffer()),
    ...['front','back'].map(name=>loader.loadAsync('assets/badge/'+name+'.webp'))
  ]);
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  const scene=new T.Scene(),card=new T.Group();
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,5000);
  camera.position.z=2000;
  scene.add(card,new T.HemisphereLight(0xfff7f4,0xb9c6e8,1.6));
  const key=new T.DirectionalLight(0xffeee7,2.1);
  key.position.set(-3,5,4);
  scene.add(key);
  const metal=new T.MeshPhongMaterial({color:0xa6a1a5,specular:0xffffff,shininess:22,side:T.DoubleSide});
  const edge=new T.MeshPhongMaterial({color:0x362b30,side:T.DoubleSide});
  // FBX parts 1,5,6,2. Each block: counts, signed XYZ in 1/10000 card widths, indices.
  const data=new Int16Array(file);
  let offset=0;
  for(const surface of [edge,front,back,metal]){
    const count=data[offset++],length=data[offset++];
    const geo=new T.BufferGeometry();
    const xyz=Float32Array.from(data.subarray(offset,offset+count*3),n=>n/10000);
    offset+=count*3;
    geo.setAttribute('position',new T.BufferAttribute(xyz,3));
    geo.setIndex(new T.BufferAttribute(new Uint16Array(file,offset*2,length),1));
    offset+=length;
    geo.computeVertexNormals();
    let mat=surface;
    if(surface.isTexture){
      surface.colorSpace=T.SRGBColorSpace;
      surface.anisotropy=4;
      const uv=[];
      for(let i=0;i<xyz.length;i+=3)
        uv.push(.5+xyz[i]*(surface===front?1:-1),.5+xyz[i+1]/1.55);
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      mat=new T.MeshPhongMaterial({color:0x000000,emissive:0xffffff,emissiveMap:surface,specular:0x282329,shininess:42,side:T.DoubleSide});
    }
    card.add(new T.Mesh(geo,mat));
  }
  // The closed swivel overlaps the FBX clip and shares its transform on both faces.
  const jointX=-.046, jointZ=.017;
  for(const [radius,height,center] of [[.035,.089,.868],[.046,.018,.847],[.044,.015,.889]]){
    const sleeve=new T.Mesh(new T.CylinderGeometry(radius,radius,height,32),metal);
    sleeve.position.set(jointX,center,jointZ);
    card.add(sleeve);
  }
  const ring=new T.Mesh(new T.TorusGeometry(.082,.012,16,56),metal);
  ring.position.set(jointX,.952,jointZ);
  ring.scale.y=.78;
  card.add(ring);
  const fabric=document.createElement('canvas');
  fabric.width=128; fabric.height=384;
  const ctx=fabric.getContext('2d');
  ctx.fillStyle='#191518';ctx.fillRect(0,0,128,384);
  for(let i=0;i<384;i+=4){
    ctx.fillStyle='#382f32';ctx.fillRect(0,i,128,1);
  }
  for(const i of [5,120]){
    ctx.fillStyle='#766064';ctx.fillRect(i,0,2,384);
  }
  ctx.fillStyle='#bf302c';
  ctx.fill(new Path2D('M64 141 Q68 183 102 192 Q68 199 64 243 Q60 199 26 192 Q60 183 64 141 M64 173 L50 192 L64 211 L78 192Z'),'evenodd');
  const weave=new T.CanvasTexture(fabric);
  weave.colorSpace=T.SRGBColorSpace;
  weave.wrapT=T.RepeatWrapping;
  const belt=new T.Mesh(new T.PlaneGeometry(1,1,1,32),new T.MeshBasicMaterial({map:weave,side:T.DoubleSide}));
  belt.frustumCulled=false;
  scene.add(belt);
  host.prepend(renderer.domElement);
  if(!entered && !reduced.matches && visible && !drag){
    x=-size*.38;
    y=rest+size*.18;
    roll=-.19;
  }
  renderer.domElement.addEventListener('webglcontextlost',()=>host.classList.remove('ready'));
  renderer.domElement.addEventListener('webglcontextrestored',wake);
  let width,height;
  render3D=()=>{
    if(width!==w||height!==h){
      width=w;height=h;
      renderer.setPixelRatio(Math.min(1.75,devicePixelRatio));
      renderer.setSize(w,h,false);
      Object.assign(camera,{left:-w/2,right:w/2,top:0,bottom:-h});
      camera.updateProjectionMatrix();
    }
    card.position.set(x,-y,0);
    card.scale.setScalar(size);
    card.rotation.set(clamp(vy/h*.22,-.4,.4),flip+clamp(-vx/w*.63,-.95,.95),roll,'ZXY');
    const end=card.localToWorld(new T.Vector3(jointX,1.002,jointZ));
        const across=new T.Vector3(1,0,0).applyQuaternion(card.quaternion);
    const len=Math.hypot(end.x,end.y);
    const bend=clamp(-vx*.026,-len*.23,len*.23);
    const pos=belt.geometry.attributes.position;
    weave.repeat.y=Math.max(.85,len/(size*.48));
    for(let i=0;i<=32;i++){
      const t=i/32,curve=Math.sin(t*Math.PI);
      const slope=(end.x+bend*Math.PI*Math.cos(t*Math.PI));
      const a=Math.atan2(slope,-end.y)*Math.min(1,t*6);
      for(let j=0;j<=1;j++){
        const d=(j-.5)*size*.135;
        const twist=t*t;
        const sign=across.x<0 ? -1 : 1;
        pos.setXYZ(i*2+j,
          t*end.x+bend*curve+d*((1-twist)*Math.cos(a)+twist*sign*across.x),
          t*end.y+d*((1-twist)*Math.sin(a)+twist*sign*across.y),
          t*end.z+d*twist*sign*across.z);
      }
    }
    pos.needsUpdate=true;
    renderer.render(scene,camera);
    if(!renderer.getContext().isContextLost()) host.classList.add('ready');
  };
  wake();
}
build().catch(error=>console.warn('使用轻量工牌',error));
