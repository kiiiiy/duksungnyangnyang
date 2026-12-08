(() => {
  const viewport=document.querySelector('#viewport');
  const stage=document.querySelector('#stage');
  const status=document.querySelector('#status');
  const presence=document.querySelector('#presence');
  const toggle=document.querySelector('#view-toggle');
  const list=document.querySelector('#locations');
  const onlinePlayers=document.querySelector('#online-players');
  const playerList=document.querySelector('#player-list');
  const markers=document.querySelector('#markers');
  if (!window.THREE) { status.textContent='Three.js 파일을 불러올 수 없어요'; return; }
  let renderer;
  try { renderer=new THREE.WebGLRenderer({antialias:true}); }
  catch(error) { status.textContent='WebGL을 시작할 수 없어요'; console.error(error); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  stage.prepend(renderer.domElement);
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0xdde9df);
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,0.1,350);
  const sun=new THREE.DirectionalLight(0xffe8c1,2.15);
  sun.position.set(-43,80,34);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-70,right:70,top:65,bottom:-65,far:205});
  sun.shadow.normalBias=0.11;
  scene.add(sun,new THREE.HemisphereLight(0xf0f6ff,0x627955,2.0));
  CAMPUS.build(scene);
  const materials = new Map();
  const sphere = new THREE.SphereGeometry(1, 20, 14);
  const cube = new THREE.BoxGeometry(1, 1, 1);
  function part(parent, geometry, color, x, y, z, sx, sy, sz) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.86 }));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function ball(parent, color, x, y, z, sx, sy, sz) {
    return part(parent, sphere, color, x, y, z, sx, sy, sz);
  }

  const cone = new THREE.ConeGeometry(1, 1, 4);
  function cat(fur, light, stripe, collar) {
    const root = new THREE.Group();
    root.position.y = 0.038;
    scene.add(root);
    const body = new THREE.Group();
    root.add(body);
    ball(body, fur, 0, 0.42, -0.1, 0.25, 0.27, 0.47);
    ball(body, light, 0, 0.42, 0.22, 0.2, 0.22, 0.16);
    ball(body, collar, 0, 0.58, 0.26, 0.2, 0.065, 0.19);
    ball(body, 0xecc473, 0, 0.56, 0.44, 0.045, 0.047, 0.032);
    const legs = [];
    for (const x of [-0.16, 0.16]) {
      for (const z of [-0.36, 0.22]) {
        const leg = new THREE.Group();
        leg.position.set(x, 0.38, z);
        ball(leg, fur, 0, -0.16, 0, 0.09, 0.16, 0.09);
        ball(leg, light, 0, -0.3, 0.025, 0.09, 0.08, 0.11);
        body.add(leg);
        legs.push(leg);
      }
    }
    const tailPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, -0.43), new THREE.Vector3(0.04, 0.55, -0.65),
      new THREE.Vector3(0.12, 0.78, -0.77), new THREE.Vector3(0.2, 0.85, -0.73)
    ]);
    const tail = part(body, new THREE.TubeGeometry(tailPath, 16, 0.063, 8, false), stripe, 0, 0, 0, 1, 1, 1);
    ball(tail, stripe, 0.2, 0.85, -0.73, 0.063, 0.063, 0.063);

    const head = new THREE.Group();
    head.position.set(0, 0.62, 0.29);
    body.add(head);
    ball(head, fur, 0, 0.14, 0.02, 0.265, 0.22, 0.21);
    for (const side of [-1, 1]) {
      const ear = part(head, cone, fur, side * 0.17, 0.34, 0.012, 0.14, 0.25, 0.13);
      ear.rotation.z = -side * 0.22;
      const inner = part(head, cone, 0xeaab9f, side * 0.17, 0.34, 0.064, 0.07, 0.16, 0.064);
      inner.rotation.z = ear.rotation.z;
      ball(head, 0x263035, side * 0.097, 0.15, 0.212, 0.035, 0.046, 0.021);
      ball(head, 0xfff3d8, side * 0.097 - 0.009, 0.166, 0.228, 0.009, 0.011, 0.008);
      ball(head, light, side * 0.046, 0.079, 0.219, 0.075, 0.048, 0.049);
      ball(head, stripe, side * 0.16, 0.245, 0.159, 0.041, 0.017, 0.015).rotation.z = side * 0.45;
    }
    ball(head, 0x955958, 0, 0.109, 0.263, 0.033, 0.022, 0.016);
    return { root, body, head, legs };
  }

  const player = cat(0xd78550, 0xffdfb3, 0xad6042, 0x458577);
  const npc = cat(0x8594b9, 0xe2e7f2, 0x66759c, 0xa65769);

  const state=WALK.create();
  let firstConnection=true;
  let mode='map';
  let selected;
  let zoom=1;
  let width=1;
  let height=1;
  const target=new THREE.Vector3(3,0,-7);
  const targetGoal=new THREE.Vector3();
  const direction=new THREE.Vector3(0.30,0.94,1.04).normalize().multiplyScalar(130);
  const labels=new Map();
  const directory=new Map();
  const peers=new Map();
  const projection=new THREE.Vector3();
  const colors=[0x75a38d,0xb07b9a,0xbe994e,0x6f96ad,0xc38d81];

  function resize() {
    width=Math.max(1,stage.clientWidth);
    height=Math.max(1,stage.clientHeight);
    renderer.setSize(width,height,false);
  }
  function view(next,place=null) {
    mode=next;
    selected=place;
    zoom=1;
    stage.classList.toggle('overview',mode==='map');
    toggle.textContent=mode==='map'?'내 덕냥이 보기':'캠퍼스 전체 보기';
    toggle.setAttribute('aria-pressed',String(mode==='map'));
    toggle.title=mode==='map'?'캐릭터 추적':'전체 지도';
    for(const [p,button] of directory) button.setAttribute('aria-pressed',String(p===place));
    for(const p of peers.values()) p.button.setAttribute('aria-pressed',String(mode==='peer'&&p.pose.id===place));
  }
  function marker(text,className) {
    const element=document.createElement('span');
    element.className=className;
    element.textContent=text;
    markers.append(element);
    return element;
  }
  for(const p of CAMPUS.places) {
    const button=document.createElement('button');
    const number=document.createElement('span');
    number.textContent=String(p.id).padStart(2,'0');
    button.type='button';
    button.append(number,p.name);
    button.addEventListener('click',()=>view('place',p));
    list.append(button);
    directory.set(p,button);
    labels.set(p,marker(String(p.id),'map-pin'));
  }
  const me=marker('나','player-pin me');
  const friend=marker('친구 NPC','player-pin npc');
  toggle.addEventListener('click',()=>view(mode==='map'?'player':'map'));
  stage.addEventListener('wheel',event=>{
    event.preventDefault();
    zoom=THREE.MathUtils.clamp(zoom+event.deltaY*0.001,0.60,1.55);
  },{passive:false});
  const observer=new ResizeObserver(resize);
  observer.observe(stage);
  resize();
  view('map');

  const keys=new Set();
  const controls=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS']);
  addEventListener('keydown',event=>{
    if (event.code==='KeyM' && !event.repeat) view(mode==='map'?'player':'map');
    if (!controls.has(event.code)) return;
    event.preventDefault();
    if (!keys.size && mode!=='player') view('player');
    keys.add(event.code);
  });
  addEventListener('keyup',event=>keys.delete(event.code));
  addEventListener('blur',()=>keys.clear());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)keys.clear();});
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));

  function placeMarker(node,x,y,z,visible=true) {
    projection.set(x,y,z).project(camera);
    const {x:px,y:py,z:pz}=projection;
    node.hidden=!visible || Math.abs(px)>0.97 || Math.abs(py)>0.94 || Math.abs(pz)>1;
    if (!node.hidden) node.style.transform='translate('+((px+1)*width/2)+'px,'+((1-py)*height/2)+'px) translate(-50%,-50%)';
  }
  function updatePeers(players) {
    const ids=new Set();
    for(const p of players) {
      ids.add(p.id);
      if (!peers.has(p.id)) {
        const avatar=cat(colors[parseInt(p.id[0],16)%colors.length],0xf4e7d7,0x6d765f,0x936045);
        avatar.root.position.set(p.x,0.038,p.z);
        avatar.root.rotation.y=p.yaw;
        const button=document.createElement('button');
        button.type='button';
        button.textContent=p.name;
        button.setAttribute('aria-pressed','false');
        button.addEventListener('click',()=>view('peer',p.id));
        playerList.append(button);
        peers.set(p.id,{avatar,node:marker(p.name,'player-pin remote'),button,pose:p,stride:0});
      }
      peers.get(p.id).pose=p;
    }
    for(const [id,p] of peers) {
      if(ids.has(id)) continue;
      p.avatar.root.traverse(node=>{if(node.geometry?.type==='TubeGeometry')node.geometry.dispose();});
      p.avatar.root.removeFromParent();
      p.node.remove();
      p.button.remove();
      peers.delete(id);
      if(mode==='peer'&&selected===id)view('player');
    }
    onlinePlayers.hidden=peers.size===0;
  }

  connectCampus(updatePeers,message=>{if(presence.textContent!==message)presence.textContent=message;},
    ()=>({x:state.x,z:state.z,yaw:state.yaw,pitch:state.pitch,moving:state.moving}),spawn=>{
      if(firstConnection&&state.x===CAMPUS.spawn.x&&state.z===CAMPUS.spawn.z&&
        spawn&&Number.isFinite(spawn.x)&&Number.isFinite(spawn.z)&&CAMPUS.open(spawn.x,spawn.z)) {
        state.x=spawn.x;
        state.z=spawn.z;
      }
      firstConnection=false;
    });

  function animate(avatar,pose,stride) {
    avatar.body.position.y=pose.moving?Math.abs(Math.sin(stride))*0.045:0;
    avatar.legs.forEach((leg,i)=>{
      leg.rotation.x=pose.moving?Math.sin(stride)*(i===0||i===3?0.42:-0.42):0;
    });
    avatar.head.rotation.x=pose.pitch;
  }
  let lastTime;
  let stride=0;
  function frame(now) {
    const dt=lastTime===undefined?0:Math.min((now-lastTime)/1000,0.05);
    lastTime=now;
    WALK.step(state,held('ArrowRight','KeyD')-held('ArrowLeft','KeyA'),held('ArrowDown','KeyS')-held('ArrowUp','KeyW'),dt);
    if(state.moving)stride+=dt*18;
    player.root.position.set(state.x,0.038,state.z);
    player.root.rotation.y=state.yaw;
    animate(player,state,stride);
    npc.root.position.set(state.npcX,0.038,state.npcZ);
    npc.root.rotation.y=state.npcYaw;
    npc.head.rotation.x=state.npcPitch;
    const message=state.elapsed!==null?'두 덕냥이가 그루밍 중이에요'
      : !state.armed?'다시 만나려면 잠시 멀어졌다 돌아오세요'
      : Math.hypot(state.x-state.npcX,state.z-state.npcZ)<12?'정문 앞 친구 NPC에게 다가가 보세요':'캠퍼스를 산책해 보세요';
    if(status.textContent!==message)status.textContent=message;
    const factor=dt===0?1:1-Math.exp(-dt*8);
    if(mode==='map')targetGoal.set(4,0,-7);
    else if(mode==='place')targetGoal.set(selected.x,0,selected.z);
    else if(mode==='peer') {
      const tracked=peers.get(selected)?.avatar.root.position;
      if(tracked)targetGoal.set(tracked.x,0,tracked.z);
    }
    else targetGoal.set(state.x,0,state.z);
    target.lerp(targetGoal,factor);
    camera.position.copy(target).add(direction);
    camera.lookAt(target);
    const aspect=width/height;
    const halfHeight=(mode==='map'?Math.max(33,53/aspect):Math.max(8,12/aspect))*zoom;
    Object.assign(camera,{left:-halfHeight*aspect,right:halfHeight*aspect,top:halfHeight,bottom:-halfHeight});
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for(const [p,node] of labels)placeMarker(node,p.x,p.h+1.2,p.z,mode==='map'||selected===p);
    placeMarker(me,state.x,1.6,state.z);
    placeMarker(friend,state.npcX,1.6,state.npcZ,mode!=='map');
    for(const p of peers.values()) {
      const {pose,avatar,node}=p;
      const root=avatar.root;
      root.position.x+=(pose.x-root.position.x)*factor;
      root.position.z+=(pose.z-root.position.z)*factor;
      const angle=pose.yaw-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*factor;
      if(pose.moving)p.stride+=dt*18;
      animate(avatar,pose,p.stride);
      placeMarker(node,root.position.x,1.7,root.position.z);
    }
    renderer.render(scene,camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
