import * as THREE from './assets/vendor/three-r185/three.module.min.js';

export function createWorldMap(stage, initialPlace) {
  const holder = stage.querySelector('#atlas-canvas');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch { stage.querySelector('#atlas-fallback').textContent = '当前设备使用静态导览，所有地标仍可探索。'; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  holder.append(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, .1, 100);
  camera.position.set(8, 6.2, 11);
  camera.lookAt(.2, .05, 0);
  scene.add(new THREE.HemisphereLight(0xd7ead7, 0x182f32, 1.7));
  const key = new THREE.DirectionalLight(0xdcf0df, 2.8); key.position.set(-3, 9, 5); scene.add(key);
  const rim = new THREE.PointLight(0x7fc9b6, 18, 25); rim.position.set(2, 2, -4); scene.add(rim);
  const alarmLight = new THREE.PointLight(0xd9483b, 0, 22); alarmLight.position.set(0, 4.2, 2.5); scene.add(alarmLight);
  const world = new THREE.Group(); scene.add(world);
  const rock = new THREE.MeshStandardMaterial({ color: 0x657873, roughness: .96, flatShading: true });
  const darkRock = new THREE.MeshStandardMaterial({ color: 0x233638, roughness: 1, flatShading: true });
  const moss = new THREE.MeshStandardMaterial({ color: 0x314d3c, roughness: .94, flatShading: true });
  const paleStone = new THREE.MeshStandardMaterial({ color: 0x5a6b62, roughness: .85, flatShading: true });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x454c4e, metalness: .72, roughness: .42 });
  const clampWireMat = new THREE.MeshBasicMaterial({ color: 0xd96b60, wireframe: true, transparent: true, opacity: .68 });
  function mesh(geometry, material, position, parent = world) { const object = new THREE.Mesh(geometry, material); object.position.set(...position); parent.add(object); return object; }
  const water = mesh(new THREE.CircleGeometry(4.6, 72), new THREE.MeshPhysicalMaterial({ color: 0x244d50, transparent: true, opacity: .65, metalness: .55, roughness: .23, side: THREE.DoubleSide }), [0, -1.65, 0]); water.rotation.x = -Math.PI / 2;
  const shore = mesh(new THREE.TorusGeometry(4.1, .025, 5, 80), new THREE.MeshBasicMaterial({ color: 0x90bba9, transparent: true, opacity: .32 }), [0, -1.62, 0]); shore.rotation.x = Math.PI / 2;
  const island = new THREE.Group(); world.add(island);
  const rockGeometry = new THREE.ConeGeometry(1.55, 2.9, 9, 3);
  const rockVertices = rockGeometry.attributes.position;
  for (let i=0;i<rockVertices.count;i++) { const x=rockVertices.getX(i),z=rockVertices.getZ(i);const variation=1+.12*Math.sin(x*8.3+z*5.7);rockVertices.setXYZ(i,x*variation,rockVertices.getY(i),z*variation); }
  rockGeometry.computeVertexNormals();
  const stone = mesh(rockGeometry, rock, [0, .55, 0], island); stone.rotation.z = Math.PI;
  mesh(new THREE.CylinderGeometry(1.57, 1.5, .2, 9), moss, [0, 2.08, 0], island);
  const random = index => { const n = Math.sin(index * 83.73) * 42758.47; return n - Math.floor(n); };
  for (let i = 0; i < 19; i++) {
    const angle = i * 2.39996;
    const ledge = mesh(new THREE.DodecahedronGeometry(.35 + random(i) * .25, 0), i % 3 === 0 ? moss : rock, [Math.cos(angle) * 1.2, 1.6 + random(i+20)*.35, Math.sin(angle)*1.2], island);
    ledge.scale.set(1, .4, 1);
  }
  const palm = new THREE.Group(); palm.position.set(-.45,2.18,-.35);island.add(palm);
  const trunk=mesh(new THREE.CylinderGeometry(.055,.1,1.1,6),darkRock,[0,.5,0],palm);trunk.rotation.z=-.14;
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const leaf=mesh(new THREE.SphereGeometry(1,7,4),moss,[Math.cos(a)*.42,.99+Math.sin(i)*.06,Math.sin(a)*.42],palm);leaf.scale.set(.18,.035,.65);leaf.rotation.y=Math.PI/2-a;leaf.rotation.z=Math.sin(a)*.15;}
  for(let i=0;i<7;i++){const a=i*2.39996;const vine=mesh(new THREE.CylinderGeometry(.013,.006,.7+(i%3)*.2,4),moss,[Math.sin(a)*1.44,1.55,Math.cos(a)*1.44],island);vine.rotation.z=Math.sin(a)*.18;}
  for (const x of [-1, 1]) mesh(new THREE.CylinderGeometry(.1, .13, .8, 6), paleStone, [x, 2.55, .3], island);
  mesh(new THREE.TorusGeometry(1, .12, 5, 18, Math.PI), paleStone, [0, 2.94, .3], island);

  // NODE-07 containment collar, spikes, and anchor chains (toggled via UI).
  const anchorGroup = new THREE.Group();
  anchorGroup.visible = false;
  world.add(anchorGroup);
  const collar = mesh(new THREE.TorusGeometry(1.78, .12, 6, 8), steelMat, [0, 1.25, 0], anchorGroup);
  collar.rotation.x = Math.PI / 2;
  const collarWire = mesh(new THREE.TorusGeometry(1.94, .03, 4, 24), clampWireMat, [0, 1.25, 0], anchorGroup);
  collarWire.rotation.x = Math.PI / 2;
  const chainAngles = [Math.PI * .2, Math.PI * .78, Math.PI * 1.25, Math.PI * 1.75];
  chainAngles.forEach(a => {
    const start = new THREE.Vector3(Math.cos(a) * 1.75, 1.25, Math.sin(a) * 1.75);
    const end = new THREE.Vector3(Math.cos(a) * 4.4, 3.85, Math.sin(a) * 4.4);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, len, 6), steelMat);
    chain.position.copy(start).add(end).multiplyScalar(.5);
    chain.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    anchorGroup.add(chain);
    const nodeGlow = mesh(new THREE.OctahedronGeometry(.11), new THREE.MeshBasicMaterial({ color: 0xe36a5b }), [start.x, start.y, start.z], anchorGroup);
    nodeGlow.rotation.y = a;
  });

  const altar = mesh(new THREE.CylinderGeometry(1.05, 1.15, .15, 12), darkRock, [0, -1.37, 0]);
  const altarRing = mesh(new THREE.TorusGeometry(.82, .018, 4, 40), new THREE.MeshBasicMaterial({ color: 0xc79883 }), [0, -1.28, 0]); altarRing.rotation.x = Math.PI / 2;
  const temple = new THREE.Group(); temple.position.set(2.7, -.7, -1.5); world.add(temple);
  mesh(new THREE.CylinderGeometry(1, 1.12, .22, 8), moss, [0, 0, 0], temple);
  for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(.1, .14, .8 + (i%2)*.35, 7), paleStone, [(i%2)*1-.5, .6, Math.floor(i/2)*.7-.3], temple);
  mesh(new THREE.BoxGeometry(1.4, .13, .15), rock, [0, 1.3, -.3], temple);
  const markerDefs = [{ id: 'lake', pos: [-2.6, -1.2, 1.2] }, { id: 'altar', pos: [0, 2.48, 0] }, { id: 'temple', pos: [2.7, .93, -1.5] }];
  const markers = markerDefs.map(def => {
    const marker = mesh(new THREE.OctahedronGeometry(.16), new THREE.MeshBasicMaterial({ color: 0xb6dec1 }), def.pos);
    marker.userData.place = def.id;
    const halo = mesh(new THREE.TorusGeometry(.3, .012, 4, 32), new THREE.MeshBasicMaterial({ color: 0xb6dec1, transparent: true, opacity: .7 }), [0, 0, 0], marker);
    halo.rotation.x = Math.PI/2;
    return marker;
  });
  const spores = new Float32Array(110*3);
  for (let i=0;i<110;i++) { spores[i*3]=(random(i+90)-.5)*10; spores[i*3+1]=random(i+300)*5-1; spores[i*3+2]=(random(i+500)-.5)*8; }
  const particlesGeometry = new THREE.BufferGeometry(); particlesGeometry.setAttribute('position', new THREE.BufferAttribute(spores,3));
  const particles = new THREE.Points(particlesGeometry, new THREE.PointsMaterial({ color: 0xc4dcb4, size: .027, transparent: true, opacity: .6, depthWrite:false })); world.add(particles);
  let selected = initialPlace;
  let visible = false;
  let frame = 0;
  let last = 0;
  let lost = false;
  const cameraTarget = new THREE.Vector3(.2,.05,0);
  function draw() { renderer.render(scene,camera); }
  function choose(place) {
    selected=place;
    markers.forEach(marker => { const active=marker.userData.place===selected; marker.material.color.setHex(active?0xe3b29c:0x94bdac); marker.scale.setScalar(active?1.35:1); });
    draw();
  }
  function setAnchors(show) {
    anchorGroup.visible = Boolean(show);
    alarmLight.intensity = show ? 22 : 0;
    draw();
  }
  function resize() { const width=holder.clientWidth, height=holder.clientHeight; if(!width||!height)return; renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();draw(); }
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(holder);
  function animate(time) {
    frame=0;
    if(!visible||document.hidden||motion.matches||lost)return;
    if(time-last>33){last=time;island.position.y=Math.sin(time*.00065)*.08;particles.rotation.y=time*.000012;draw();}
    frame=requestAnimationFrame(animate);
  }
  function run() { cancelAnimationFrame(frame);frame=0;if(visible&&!document.hidden&&!motion.matches&&!lost)frame=requestAnimationFrame(animate);else if(!lost)draw(); }
  const visibilityObserver=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;run();},{threshold:.05});visibilityObserver.observe(stage);
  document.addEventListener('visibilitychange',run);motion.addEventListener('change',run);
  addEventListener('pagehide',()=>cancelAnimationFrame(frame));addEventListener('pageshow',run);
  document.addEventListener('terra:place',event=>choose(event.detail));
  document.addEventListener('terra:anchors',event=>setAnchors(event.detail));
  document.querySelectorAll('[data-turn]').forEach(button=>button.addEventListener('click',()=>{world.rotation.y+=Number(button.dataset.turn)*Math.PI/6;draw();}));
  document.querySelector('#reset-atlas').addEventListener('click',()=>{world.rotation.y=0;camera.position.set(8,6.2,11);camera.lookAt(cameraTarget);draw();});
  let drag=null;
  canvas.addEventListener('pointerdown',event=>{if(!event.isPrimary||event.button!==0)return;drag={id:event.pointerId,x:event.clientX,y:event.clientY,angle:world.rotation.y,moved:false};canvas.setPointerCapture(event.pointerId);});
  canvas.addEventListener('pointermove',event=>{if(drag?.id!==event.pointerId)return;const dx=event.clientX-drag.x;if(Math.abs(dx)>6)drag.moved=true;world.rotation.y=drag.angle+dx*.007;draw();});
  const raycaster=new THREE.Raycaster();
  canvas.addEventListener('pointerup',event=>{
    if(drag?.id!==event.pointerId)return;
    if(!drag.moved&&Math.abs(event.clientY-drag.y)<8){const rect=canvas.getBoundingClientRect();const mouse=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(mouse,camera);const hit=raycaster.intersectObjects(markers,false)[0];if(hit)document.querySelector(`[data-place="${hit.object.userData.place}"]`).click();}
    drag=null;
  });
  for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>{drag=null;});
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;cancelAnimationFrame(frame);resizeObserver.disconnect();visibilityObserver.disconnect();holder.hidden=true;stage.classList.remove('is-3d');stage.querySelector('#atlas-fallback').textContent='三维导览已暂停，仍可使用地点列表探索。';});
  stage.classList.add('is-3d');choose(selected);resize();
}
