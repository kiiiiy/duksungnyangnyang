(() => {
  const viewport=document.querySelector('#viewport');
  const stage=document.querySelector('#stage');
  const status=document.querySelector('#status');
  const presence=document.querySelector('#presence');
  const viewButtons=document.querySelectorAll('[data-view]');
  const cameraHint=document.querySelector('#camera-hint');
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
  const overheadCamera=new THREE.OrthographicCamera(-1,1,1,-1,0.1,350);
  const eyeCamera=new THREE.PerspectiveCamera(67,1,0.06,160);
  let camera=overheadCamera;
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
  function cat(fur, light, stripe, collar, design='tabby') {
    const root = new THREE.Group();
    root.position.y = 0.038;
    scene.add(root);
    const body = new THREE.Group();
    root.add(body);
    ball(body, fur, 0, 0.42, -0.1, 0.25, 0.27, 0.47);
    ball(body, light, 0, 0.42, 0.22, 0.2, 0.22, 0.16);
    if(design==='tuxedo')ball(body,0xfff4e0,0,0.38,0.29,0.19,0.20,0.13);
    if(design==='patches') {
      for(const side of [-1,1])ball(body,0xf4c79d,side*0.19,0.46,-0.16,0.07,0.16,0.23);
    }
    if(design==='tabby') {
      for(const side of [-1,1])for(const z of [-0.31,-0.13,0.05]) {
        ball(body,stripe,side*0.22,0.47,z,0.035,0.105,0.032);
      }
    }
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
    if(design==='patches')ball(head,0xf4c79d,-0.11,0.20,0.155,0.12,0.13,0.07);
    for (const side of [-1, 1]) {
      const ear = part(head, cone, fur, side * 0.17, 0.34, 0.012, 0.14, 0.25, 0.13);
      ear.rotation.z = -side * 0.22;
      const inner = part(head, cone, 0xeaab9f, side * 0.17, 0.34, 0.064, 0.07, 0.16, 0.064);
      inner.rotation.z = ear.rotation.z;
      ball(head, 0x263035, side * 0.097, 0.15, 0.212, 0.035, 0.046, 0.021);
      ball(head, 0xfff3d8, side * 0.097 - 0.009, 0.166, 0.228, 0.009, 0.011, 0.008);
      ball(head, light, side * 0.046, 0.079, 0.219, 0.075, 0.048, 0.049);
      if(design==='tabby')ball(head, stripe, side * 0.16, 0.245, 0.159, 0.041, 0.017, 0.015).rotation.z = side * 0.45;
    }
    ball(head, 0x955958, 0, 0.109, 0.263, 0.033, 0.022, 0.016);
    return { root, body, head, legs };
  }

  function makeAvatar(profile) {
    const fur=new THREE.Color(CAMPUS_DATA.colors[profile.color]);
    const light=profile.design==='tuxedo'?0xfff4e0:fur.clone().lerp(new THREE.Color(0xffdbae),0.38).getHex();
    return cat(fur.getHex(),light,fur.clone().multiplyScalar(0.56).getHex(),0x458577,profile.design);
  }
  function disposeAvatar(avatar) {
    avatar.root.traverse(node=>{if(node.geometry?.type==='TubeGeometry')node.geometry.dispose();});
    avatar.root.removeFromParent();
  }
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
  const defaultOrbit=Math.atan2(direction.x,direction.z);
  const defaultElevation=Math.asin(direction.y/direction.length());
  const eyeLook=new THREE.Vector3();
  let orbitYaw=defaultOrbit;
  let orbitPitch=defaultElevation;
  let firstYaw=state.yaw;
  let firstPitch=-0.11;
  const labels=new Map();
  const directory=new Map();
  const peers=new Map();
  const bubbles=new Map();
  const greetings=new Map();
  const stamps=new Map();
  const projection=new THREE.Vector3();
  const stampGeometry=new THREE.PlaneGeometry(2.2,2.2);
  const photographers=CAMPUS_PHOTOS.createPhotographers(scene,part,ball,cube);
  const care=CAMPUS_CARE.create(scene,part,ball,cube);
  const capture=CAMPUS_PHOTOS.setupCapture(()=>{
    renderer.render(scene,camera);
    return renderer.domElement;
  },message=>social.notice(message));
  const poseMenu=document.querySelector('#pose-menu');
  const poseToggle=document.querySelector('#pose-toggle');
  const photoFlash=document.querySelector('#photo-flash');
  let photo;
  let photoBlend=0;
  let photoHintUntil=0;
  let ownId;
  let player;

  function resize() {
    width=Math.max(1,stage.clientWidth);
    height=Math.max(1,stage.clientHeight);
    renderer.setSize(width,height,false);
  }
  function view(next,place=null) {
    if(next==='first'&&mode!=='first') {
      firstYaw=state.yaw;
      firstPitch=-0.11;
    }
    mode=next;
    selected=place;
    zoom=1;
    stage.classList.toggle('overview',mode==='map');
    stage.classList.toggle('look-view',mode==='player'||mode==='first');
    for(const button of viewButtons)button.setAttribute('aria-pressed',String(button.dataset.view===mode));
    cameraHint.textContent=mode==='first'?'덕냥이 눈높이 · 드래그해서 둘러보기'
      : mode==='player'?'내 덕냥이 따라가기 · 드래그해서 둘러보기'
      : mode==='map'?'캠퍼스 전체를 위에서 보기':'선택한 위치 보기';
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
    button.append(number,p.id===CAMPUS_DATA.guestbook.placeId?p.name+' · 방명록':p.name);
    button.addEventListener('click',()=>view('place',p));
    list.append(button);
    directory.set(p,button);
    labels.set(p,marker(String(p.id),'map-pin'));
  }
  const me=marker('나','player-pin me');
  const friend=marker('NPC 덕냥이','player-pin npc');
  const npcBubble=marker('나는 덕냥이다','speech-bubble');
  const social=createSocialUI(profile=>{
    if(player)disposeAvatar(player);
    player=makeAvatar(profile);
    me.textContent=profile.name+' · 나';
  });
  const localProfile=social.profile();
  player=makeAvatar(localProfile);
  me.textContent=localProfile.name+' · 나';
  for(const button of viewButtons)button.addEventListener('click',()=>view(button.dataset.view));
  stage.addEventListener('wheel',event=>{
    event.preventDefault();
    zoom=THREE.MathUtils.clamp(zoom+event.deltaY*0.001,0.60,1.55);
  },{passive:false});
  const observer=new ResizeObserver(resize);
  observer.observe(stage);
  resize();
  view('map');

  const keys=new Set();
  const joystick=document.querySelector('#joystick');
  const thumb=joystick.querySelector('.joystick-thumb');
  const stick={id:null,x:0,z:0};
  let look=null;
  function resetStick() {
    const id=stick.id;
    stick.id=null;
    stick.x=stick.z=0;
    thumb.style.removeProperty('--stick-x');
    thumb.style.removeProperty('--stick-y');
    joystick.removeAttribute('data-active');
    if(id!==null&&joystick.hasPointerCapture(id))joystick.releasePointerCapture(id);
  }
  function moveStick(event) {
    const rect=joystick.getBoundingClientRect();
    const radius=rect.width*0.28;
    if(!radius)return;
    const x=event.clientX-rect.left-rect.width/2;
    const y=event.clientY-rect.top-rect.height/2;
    const length=Math.hypot(x,y);
    const thumbScale=Math.min(1,radius/(length||1));
    thumb.style.setProperty('--stick-x',x*thumbScale+'px');
    thumb.style.setProperty('--stick-y',y*thumbScale+'px');
    const strength=length>6?Math.min(1,(length-6)/Math.max(1,radius-6))/length:0;
    stick.x=x*strength;
    stick.z=y*strength;
    if(strength&&mode!=='player'&&mode!=='first')view('player');
  }
  joystick.addEventListener('pointerdown',event=>{
    if(stick.id!==null||event.button!==0||document.querySelector('dialog[open]'))return;
    event.preventDefault();
    stick.id=event.pointerId;
    joystick.setPointerCapture(stick.id);
    joystick.setAttribute('data-active','');
    moveStick(event);
  });
  joystick.addEventListener('pointermove',event=>{if(event.pointerId===stick.id)moveStick(event);});
  for(const type of ['pointerup','pointercancel','lostpointercapture']) {
    joystick.addEventListener(type,event=>{if(event.pointerId===stick.id)resetStick();});
  }
  function clearMovement() {
    keys.clear();
    resetStick();
    stopLooking();
  }
  function switchPerspective() {
    view(mode==='first'?'player':'first');
  }
  function stopLooking() {
    const previous=look;
    look=null;
    stage.removeAttribute('data-looking');
    if(previous&&stage.hasPointerCapture(previous.id))stage.releasePointerCapture(previous.id);
  }
  stage.addEventListener('pointerdown',event=>{
    if(look||event.button!==0||(mode!=='player'&&mode!=='first'))return;
    look={id:event.pointerId,x:event.clientX,y:event.clientY};
    stage.setPointerCapture(event.pointerId);
    stage.setAttribute('data-looking','');
  });
  stage.addEventListener('pointermove',event=>{
    if(look?.id!==event.pointerId)return;
    const dx=event.clientX-look.x,dy=event.clientY-look.y;
    look.x=event.clientX;look.y=event.clientY;
    if(mode==='first') {
      firstYaw-=dx*0.006;
      firstPitch=THREE.MathUtils.clamp(firstPitch-dy*0.005,-1.10,1.10);
    } else if(mode==='player') {
      orbitYaw-=dx*0.006;
      orbitPitch=THREE.MathUtils.clamp(orbitPitch+dy*0.004,0.36,1.20);
    }
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']) {
    stage.addEventListener(type,event=>{if(look?.id===event.pointerId)stopLooking();});
  }
  const controls=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS']);
  const help=document.querySelector('#shortcut-dialog');
  const shortcutGroups=[
    ['이동·시점',[
      [null,'WASD / 방향키','이동'],[null,'드래그','둘러보기','1인칭·3인칭'],
      [null,'마우스 휠','확대·축소','전체 지도·3인칭'],
      ['KeyM','M','전체 지도',()=>view('map')],
      ['KeyV','V','1인칭·3인칭 전환',switchPerspective],
      [null,'클릭','장소·접속자 보기','오른쪽 목록']
    ]],
    ['상호작용',[
      ['KeyF','F','건물 스탬프 받기','#collect-button','미수집 장소 근처'],
      ['KeyG','G','보상 도장 찍기','#stamp-button','스탬프 21개 수집 후'],
      ['KeyT','T','참치 먹기','#eat-tuna','참치캔 근처'],
      ['KeyL','L','화장실 사용','#use-litter','참치 5개를 먹고 화장실 근처'],
      ['KeyB','B','영근터 방명록','#guestbook-open','표지판 근처'],
      ['KeyE','E','인사하기','#greet-button','다른 덕냥이 근처'],
      [null,'자동','NPC 그루밍','정문 NPC에 다가가기']
    ]],
    ['모션·사진',[
      ['KeyO','O','모션 메뉴','#pose-toggle'],
      ['Digit1','1','식빵 굽기',()=>beginPose('loaf')],
      ['Digit2','2','뒹굴기',()=>beginPose('roll')],
      ['KeyC','C','현재 화면 캡처','#capture'],
      ['KeyK','K','찍은 사진 보기','#last-photo','모션 촬영 후'],
      [null,'Tab / Enter','사진 복사·저장','캡처 팝업에서 버튼 선택']
    ]],
    ['채팅·메뉴',[
      ['KeyJ','J','채팅 입력',()=>{
        if(document.querySelector('#chat-panel').hidden)document.querySelector('#chat-toggle').click();
        document.querySelector('#chat-input').focus();
      }],
      [null,'Enter','채팅 전송·방명록 남기기','입력창에서'],
      ['KeyP','P','덕냥이 꾸미기','#profile-open'],
      ['KeyU','U','스탬프 목록','#collection-open'],
      ['KeyH','H','단축키 안내','#shortcut-help'],
      [null,'Esc','팝업 닫기']
    ]]
  ];
  const shortcutActions=new Map();
  const shortcutList=document.querySelector('#shortcut-list');
  for(const [title,rows] of shortcutGroups) {
    const section=document.createElement('section');
    section.className='shortcut-group';
    const heading=document.createElement('h3');
    heading.textContent=title;
    const list=document.createElement('dl');
    for(const [code,key,label,action,condition] of rows) {
      if(code)shortcutActions.set(code,{action,condition});
      const row=document.createElement('div');
      const term=document.createElement('dt');
      term.textContent=label;
      const detail=condition??(typeof action==='string'&&!code?action:null);
      if(detail){const small=document.createElement('small');small.textContent=detail;term.append(small);}
      const value=document.createElement('dd');
      const badge=document.createElement('kbd');
      badge.textContent=key;
      value.append(badge);
      row.append(term,value);
      list.append(row);
    }
    section.append(heading,list);
    shortcutList.append(section);
  }
  document.querySelector('#shortcut-help').addEventListener('click',()=>{
    clearMovement();
    if(!help.open)help.showModal();
  });
  const welcome=document.querySelector('#welcome-dialog');
  function openWelcome() {
    clearMovement();
    if(!welcome.open)welcome.showModal();
  }
  document.querySelector('#welcome-help').addEventListener('click',openWelcome);
  openWelcome();
  addEventListener('keydown',event=>{
    if(event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable],dialog'))return;
    if(document.querySelector('dialog[open]'))return;
    if(!event.repeat&&!event.ctrlKey&&!event.metaKey&&!event.altKey) {
      const shortcut=shortcutActions.get(event.code)||(['1','2'].includes(event.key)&&shortcutActions.get('Digit'+event.key));
      if(shortcut) {
        event.preventDefault();
        if(typeof shortcut.action==='function')shortcut.action();
        else {
          const button=document.querySelector(shortcut.action);
          if(!button.hidden&&!button.disabled)button.click();
          else if(shortcut.condition)social.notice(shortcut.condition+'에 사용할 수 있어요.');
        }
        return;
      }
    }
    if (!controls.has(event.code)) return;
    event.preventDefault();
    if (!keys.size && mode!=='player'&&mode!=='first') view('player');
    keys.add(event.code);
  });
  addEventListener('keyup',event=>keys.delete(event.code));
  addEventListener('blur',clearMovement);
  addEventListener('focusin',event=>{if(event.target instanceof Element&&event.target.closest('input,textarea,select,dialog'))clearMovement();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearMovement();});
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));

  function showPoseMenu(open) {
    poseMenu.hidden=!open;
    poseToggle.setAttribute('aria-expanded',String(open));
  }
  poseToggle.addEventListener('click',()=>showPoseMenu(poseMenu.hidden));
  poseMenu.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    showPoseMenu(false);
    beginPose(button.dataset.pose);
  });
  function beginPose(kind) {
    if(!Object.hasOwn(CAMPUS_PHOTOS.kinds,kind))return;
    if(photo||state.elapsed!==null||greetings.has(ownId)||care.self(ownId,Date.now())) {
      social.notice('지금 동작이 끝나면 다시 눌러 주세요.');
      return;
    }
    clearMovement();
    showPoseMenu(false);
    capture.clear();
    photo={kind,started:Date.now(),shot:false,restore:mode==='first'?{yaw:firstYaw,pitch:firstPitch}:null};
    view('player');
  }
  document.querySelector('#capture').addEventListener('click',()=>showPoseMenu(false));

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
      const profile=CAMPUS_DATA.profile(p);
      if (!peers.has(p.id)) {
        const avatar=makeAvatar(profile);
        avatar.root.position.set(p.x,0.038,p.z);
        avatar.root.rotation.y=p.yaw;
        const button=document.createElement('button');
        button.type='button';
        button.textContent=p.name;
        button.setAttribute('aria-pressed','false');
        button.addEventListener('click',()=>view('peer',p.id));
        playerList.append(button);
        peers.set(p.id,{avatar,node:marker(profile.name,'player-pin remote'),button,pose:p,profile,stride:0});
      }
      const existing=peers.get(p.id);
      if(existing.profile.design!==profile.design||existing.profile.color!==profile.color) {
        const old=existing.avatar;
        existing.avatar=makeAvatar(profile);
        existing.avatar.root.position.copy(old.root.position);
        existing.avatar.root.rotation.copy(old.root.rotation);
        disposeAvatar(old);
      }
      if(existing.profile.name!==profile.name)existing.node.textContent=existing.button.textContent=profile.name;
      const emote=Object.hasOwn(CAMPUS_PHOTOS.kinds,p.emote)?p.emote:null;
      const tag=emote?emote+':'+p.emoteAt:null;
      if(existing.photoTag!==tag) {
        existing.photoTag=tag;
        existing.photo=emote?{kind:emote,started:Date.now()}:null;
      }
      existing.profile=profile;
      existing.pose=p;
    }
    for(const [id,p] of peers) {
      if(ids.has(id)) continue;
      disposeAvatar(p.avatar);
      p.node.remove();
      p.button.remove();
      photographers.remove(id);
      care.remove(id);
      peers.delete(id);
      if(mode==='peer'&&selected===id)view('player');
    }
    onlinePlayers.hidden=peers.size===0;
  }

  function say(id,text) {
    if(!bubbles.has(id))bubbles.set(id,{node:marker('','speech-bubble'),expires:0});
    const bubble=bubbles.get(id);
    bubble.node.textContent=text;
    bubble.expires=Date.now()+6500;
  }

  function refreshStamps(records) {
    const now=Date.now();
    const ids=new Set(records.filter(record=>record.expires>now).map(record=>record.id));
    for(const [id,stamp] of stamps) {
      if(ids.has(id))continue;
      stamp.mesh.removeFromParent();
      stamp.mesh.material.map.dispose();
      stamp.mesh.material.dispose();
      stamps.delete(id);
    }
    for(const stamp of records) {
      if(!ids.has(stamp.id)||stamps.has(stamp.id))continue;
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=256;
      const ctx=canvas.getContext('2d');
      ctx.beginPath();
      ctx.arc(128,128,110,0,Math.PI*2);
      ctx.fillStyle='#f8ebcd';
      ctx.fill();
      ctx.strokeStyle='#684840';
      ctx.lineWidth=8;
      ctx.stroke();
      paintCampusCat(ctx,stamp.profile,128,114,138);
      ctx.font='bold 23px sans-serif';
      ctx.fillStyle='#4e3431';
      ctx.textAlign='center';
      ctx.fillText(stamp.profile.name,128,193,170);
      const map=new THREE.CanvasTexture(canvas);
      map.colorSpace=THREE.SRGBColorSpace;
      const mesh=new THREE.Mesh(stampGeometry,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
      mesh.rotation.x=-Math.PI/2;
      const ground=CAMPUS_DATA.places.find(p=>['field','track','park'].includes(p.type)&&
        Math.abs(stamp.x-p.x)<=p.w/2&&Math.abs(stamp.z-p.z)<=p.d/2);
      mesh.position.set(stamp.x,ground?.type==='track'?0.287:ground?.type==='field'?0.178:ground?.type==='park'?0.142:0.118,stamp.z);
      scene.add(mesh);
      stamps.set(stamp.id,{mesh,expires:stamp.expires});
    }
  }

  function onSocial(data,id) {
    if(id)ownId=id;
    care.event(data,ownId);
    if(data.type==='social') {
      social.setReady(true);
      social.history(data.chat,data.book);
      refreshStamps(data.marks);
    } else if(data.type==='disconnected'||data.type==='unsupported') {
      social.setReady(false);
      ownId=undefined;
      if(data.type==='unsupported')social.notice('꾸미기 동기화와 서버 기능은 새 서버 배포 후 활성화돼요.');
    } else if(data.type==='chat') {
      social.chat(data.entry);
      say(data.entry.peerId,data.entry.text);
    } else if(data.type==='book')social.book(data.entry);
    else if(data.type==='progress')social.progress(data.collected,data.unlocked);
    else if(data.type==='marks')refreshStamps(data.marks);
    else if(data.type==='notice')social.notice(data.message);
    else if(data.type==='greet') {
      const now=Date.now();
      for(const [cat,other] of [[data.a,data.b],[data.b,data.a]]) {
        const yaw=Math.atan2(other.x-cat.x,other.z-cat.z);
        greetings.set(cat.id,{now,yaw});
        say(cat.id,'안녕!');
      }
    }
  }

  const transport=connectCampus(updatePeers,message=>{if(presence.textContent!==message)presence.textContent=message;},
    ()=>({x:state.x,z:state.z,yaw:state.yaw,pitch:state.pitch,moving:state.moving,emote:photo?.kind}),spawn=>{
      if(firstConnection&&state.x===CAMPUS.spawn.x&&state.z===CAMPUS.spawn.z&&
        spawn&&Number.isFinite(spawn.x)&&Number.isFinite(spawn.z)&&CAMPUS.open(spawn.x,spawn.z)) {
        state.x=spawn.x;
        state.z=spawn.z;
      }
      firstConnection=false;
    },onSocial,()=>({token:social.token,profile:social.profile()}));
  social.transport(transport);
  care.connect(transport);

  function animate(avatar,pose,stride) {
    CAMPUS_PHOTOS.resetAvatar(avatar);
    avatar.body.position.y=pose.moving?Math.abs(Math.sin(stride))*0.045:0;
    avatar.legs.forEach((leg,i)=>{
      leg.rotation.x=pose.moving?Math.sin(stride)*(i===0||i===3?0.42:-0.42):0;
    });
    avatar.head.rotation.x=pose.pitch;
  }
  let lastTime;
  let stride=0;
  let socialTick=0;
  function applyGreeting(avatar,greeting,now) {
    if(!greeting)return;
    const phase=(now-greeting.now)/1650;
    avatar.root.rotation.y=greeting.yaw;
    avatar.head.rotation.x=0.40*Math.sin(2*Math.PI*phase)**2;
  }
  function walkingInput() {
    const x=held('ArrowRight','KeyD')-held('ArrowLeft','KeyA');
    const z=held('ArrowDown','KeyS')-held('ArrowUp','KeyW');
    if(mode==='first') {
      const sin=Math.sin(firstYaw),cos=Math.cos(firstYaw);
      const side=x+stick.x,back=z+stick.z;
      return {x:-side*cos-back*sin,z:side*sin-back*cos};
    }
    const keyboardYaw=orbitYaw-defaultOrbit;
    return {
      x:x*Math.cos(keyboardYaw)+z*Math.sin(keyboardYaw)+stick.x*Math.cos(orbitYaw)+stick.z*Math.sin(orbitYaw),
      z:z*Math.cos(keyboardYaw)-x*Math.sin(keyboardYaw)+stick.z*Math.cos(orbitYaw)-stick.x*Math.sin(orbitYaw)
    };
  }
  function frame(now) {
    const dt=lastTime===undefined?0:Math.min((now-lastTime)/1000,0.05);
    lastTime=now;
    const wallTime=Date.now();
    if(photo&&wallTime-photo.started>=CAMPUS_PHOTOS.duration) {
      const restore=photo.restore;
      photo=undefined;
      if(restore&&mode==='player') {
        view('first');
        firstYaw=restore.yaw;
        firstPitch=restore.pitch;
      }
    }
    const phase=photo?(wallTime-photo.started)/CAMPUS_PHOTOS.duration:0;
    for(const [id,greeting] of greetings)if(wallTime-greeting.now>=1650)greetings.delete(id);
    const currentGreeting=greetings.get(ownId);
    const currentCare=care.self(ownId,wallTime);
    const usingLitter=currentCare?.kind==='litter';
    if(usingLitter) {
      const {x,z}=CAMPUS_DATA.litter;
      Object.assign(state,{x,z,yaw:Math.PI,moving:false});
    } else if(photo||currentCare)state.moving=false;
    else if(currentGreeting&&state.elapsed===null) {
      state.yaw=currentGreeting.yaw;
      state.moving=false;
    } else {
      const input=walkingInput();
      WALK.step(state,input.x,input.z,dt);
    }
    if(state.moving)stride+=dt*18;
    player.root.position.set(state.x,0.038,state.z);
    player.root.rotation.y=state.yaw;
    animate(player,state,stride);
    CAMPUS_CARE.animate(player,currentCare,wallTime);
    let photographer;
    if(photo) {
      CAMPUS_PHOTOS.poseAvatar(player,photo.kind,phase);
      photographer=photographers.place('local',state.x,state.z,photo.kind,phase);
    } else {
      photographers.hide('local');
      if(state.elapsed===null&&!currentCare)applyGreeting(player,currentGreeting,wallTime);
    }
    npc.root.position.set(state.npcX,0.038,state.npcZ);
    npc.root.rotation.y=state.npcYaw;
    npc.head.rotation.x=state.npcPitch;
    const message=photo?(photo.shot?'찰칵! · 모션 메뉴에서 사진 보기':CAMPUS_PHOTOS.kinds[photo.kind]+' · 촬영 중')
      : usingLitter?'모래 화장실 사용 중'
      : currentCare?.kind==='eat'?'냠냠, 참치 먹는 중'
      : wallTime<photoHintUntil?'모션 메뉴에서 찍은 사진을 볼 수 있어요'
      : state.elapsed!==null?'두 덕냥이가 그루밍 중이에요'
      : !state.armed?'다시 만나려면 잠시 멀어졌다 돌아오세요'
      : Math.hypot(state.x-state.npcX,state.z-state.npcZ)<12?'정문 앞 NPC 덕냥이에게 다가가 보세요':'캠퍼스를 산책해 보세요';
    if(status.textContent!==message)status.textContent=message;
    const factor=dt===0?1:1-Math.exp(-dt*8);
    const inFirst=mode==='first'&&!photo&&!usingLitter;
    camera=inFirst?eyeCamera:overheadCamera;
    player.root.visible=!inFirst;
    if(photographer)targetGoal.set((state.x+photographer.x)*0.5,0.55,(state.z+photographer.z)*0.5);
    else if(usingLitter)targetGoal.set(state.x,0.35,state.z);
    else if(mode==='map')targetGoal.set(4,0,-7);
    else if(mode==='place')targetGoal.set(selected.x,0,selected.z);
    else if(mode==='peer') {
      const tracked=peers.get(selected)?.avatar.root.position;
      if(tracked)targetGoal.set(tracked.x,0,tracked.z);
    }
    else targetGoal.set(state.x,0,state.z);
    const aspect=width/height;
    target.lerp(targetGoal,factor);
    if(inFirst) {
      eyeCamera.position.set(state.x,0.82,state.z);
      eyeLook.set(Math.sin(firstYaw)*Math.cos(firstPitch),Math.sin(firstPitch),Math.cos(firstYaw)*Math.cos(firstPitch));
      eyeCamera.lookAt(eyeLook.add(eyeCamera.position));
      eyeCamera.aspect=aspect;
    } else {
      const azimuth=mode==='player'?orbitYaw:defaultOrbit;
      const elevation=mode==='player'?orbitPitch:defaultElevation;
      direction.set(Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),Math.cos(azimuth)*Math.cos(elevation)).multiplyScalar(130);
      overheadCamera.position.copy(target).add(direction);
      overheadCamera.lookAt(target);
      photoBlend+=((photo ? 1 : usingLitter ? 0.62 : 0)-photoBlend)*factor;
      const ordinaryHeight=(mode==='map'?Math.max(33,53/aspect):Math.max(8,12/aspect))*zoom;
      const halfHeight=THREE.MathUtils.lerp(ordinaryHeight,Math.max(2.65,3.45/aspect),photoBlend);
      Object.assign(overheadCamera,{left:-halfHeight*aspect,right:halfHeight*aspect,top:halfHeight,bottom:-halfHeight});
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for(const [p,node] of labels)placeMarker(node,p.x,p.h+1.2,p.z,mode==='map'||selected===p);
    placeMarker(me,state.x,1.6,state.z,!inFirst);
    placeMarker(friend,state.npcX,1.6,state.npcZ,mode!=='map');
    placeMarker(npcBubble,state.npcX,2.45,state.npcZ,mode!=='map');
    let nearest;
    let nearestDistance=3;
    for(const p of peers.values()) {
      const {pose,avatar,node}=p;
      const root=avatar.root;
      root.position.x+=(pose.x-root.position.x)*factor;
      root.position.z+=(pose.z-root.position.z)*factor;
      const angle=pose.yaw-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*factor;
      if(pose.moving)p.stride+=dt*18;
      animate(avatar,pose,p.stride);
      const peerCare=care.remote(pose.id,wallTime);
      CAMPUS_CARE.animate(avatar,peerCare,wallTime);
      const otherPhase=p.photo?(wallTime-p.photo.started)/CAMPUS_PHOTOS.duration:1;
      if(otherPhase<1) {
        CAMPUS_PHOTOS.poseAvatar(avatar,p.photo.kind,otherPhase);
        photographers.place(pose.id,root.position.x,root.position.z,p.photo.kind,otherPhase);
      } else {
        photographers.hide(pose.id);
        if(!peerCare)applyGreeting(avatar,greetings.get(pose.id),wallTime);
      }
      placeMarker(node,root.position.x,1.7,root.position.z);
      const distance=Math.hypot(state.x-pose.x,state.z-pose.z);
      if(distance<nearestDistance){nearestDistance=distance;nearest=pose;}
    }
    for(const [id,bubble] of bubbles) {
      const avatar=id===ownId?player:peers.get(id)?.avatar;
      if(wallTime>=bubble.expires||!avatar){bubble.node.remove();bubbles.delete(id);continue;}
      const {x,z}=avatar.root.position;
      placeMarker(bubble.node,x,2.45,z);
    }
    if(now>=socialTick) {
      socialTick=now+90;
      social.actions(state.x,state.z,state.elapsed===null&&!currentGreeting&&!photo&&!currentCare?nearest:undefined,CAMPUS.open(state.x,state.z));
      for(const [id,stamp] of stamps)if(wallTime>=stamp.expires) {
        stamp.mesh.removeFromParent();
        stamp.mesh.material.map.dispose();
        stamp.mesh.material.dispose();
        stamps.delete(id);
      }
    }
    care.tick(now,wallTime,state.x,state.z,Boolean(photo||currentGreeting||currentCare||state.elapsed!==null));
    renderer.render(scene,camera);
    if(photo&&!photo.shot&&phase>=CAMPUS_PHOTOS.shutterTime[photo.kind]) {
      photo.shot=true;
      photoHintUntil=wallTime+6500;
      photoFlash.hidden=false;
      setTimeout(()=>{photoFlash.hidden=true;},140);
      capture.remember();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
