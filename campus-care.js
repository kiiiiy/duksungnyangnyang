const CAMPUS_CARE=(()=>{
  const {tuna,litter,tunaRespawnMs,careDurations}=CAMPUS_DATA;
  const practiceKey='duksung.tuna.practice.v1';

  function createScene(scene,part,ball,cube) {
    const circle=new THREE.CylinderGeometry(1,1,1,32);
    const rim=new THREE.CylinderGeometry(1,1,1,36);
    const panel=(w,h,draw)=>{
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');
      draw(ctx,w,h);
      const map=new THREE.CanvasTexture(canvas);
      map.colorSpace=THREE.SRGBColorSpace;
      return new THREE.MeshBasicMaterial({map,transparent:true});
    };
    const lidArt=panel(192,192,(ctx,w,h)=>{
      ctx.fillStyle='#90d8cc';
      ctx.fillRect(0,0,w,h);
      ctx.beginPath();
      ctx.arc(96,96,78,0,Math.PI*2);
      ctx.fillStyle='#e5fae7';
      ctx.fill();
      ctx.fillStyle='#347e82';
      ctx.beginPath();
      ctx.ellipse(98,81,28,12,0,0,Math.PI*2);
      ctx.moveTo(72,81);ctx.lineTo(53,70);ctx.lineTo(53,92);ctx.closePath();
      ctx.fill();
      ctx.fillStyle='#e5fae7';
      ctx.beginPath();
      ctx.arc(113,79,3,0,Math.PI*2);
      ctx.fill();
      ctx.fillStyle='#24545e';
      ctx.font='bold 32px sans-serif';
      ctx.textAlign='center';
      ctx.fillText('참치',96,132);
    });
    const disc=new THREE.CircleGeometry(.39,28);
    const cans=tuna.map((spot,index)=>{
      const root=new THREE.Group();
      root.position.set(spot.x,0.78,spot.z);
      scene.add(root);
      part(root,circle,0x488f97,0,0,0,.42,.27,.42);
      for(const y of [-.132,.141])part(root,rim,0xdce5df,0,y,0,.444,.052,.444);
      part(root,circle,0x8bc7c6,0,-.025,0,.425,.054,.425);
      const lid=new THREE.Mesh(disc,lidArt);
      lid.position.y=.170;
      lid.rotation.x=-Math.PI/2;
      root.add(lid);
      return {root,spot,index};
    });

    const tray=new THREE.Group();
    scene.add(tray);
    tray.position.set(litter.x,0.038,litter.z);
    const box=(color,x,y,z,w,h,d)=>part(tray,cube,color,x,y,z,w,h,d);
    box(0x6fb4ac,0,.085,0,2.24,.17,2.24);
    box(0xe3c797,0,.176,0,1.96,.078,1.96);
    box(0x91c8b6,0,.25,-1.02,2.18,.34,.19);
    for(const side of [-1,1]) {
      box(0x91c8b6,side*1.02,.25,0,.19,.34,2.18);
      box(0x91c8b6,side*.74,.205,1.02,.73,.24,.19);
    }
    box(0x91c8b6,0,.15,1.02,.77,.13,.19);
    for(const [x,z] of [[-.63,-.45],[.65,-.47],[-.56,.42],[.55,.55],[.3,-.11]]) {
      ball(tray,0xf5dfb6,x,.219,z,.050,.019,.058);
    }
    const signArt=panel(256,108,(ctx,w,h)=>{
      ctx.fillStyle='#fbefd5';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#a3bc9b';ctx.lineWidth=4;ctx.strokeRect(7,7,w-14,h-14);
      ctx.font='bold 41px sans-serif';ctx.fillStyle='#426358';ctx.textAlign='center';
      ctx.fillText('고양이 화장실',w/2,68,221);
    });
    box(0x768e75,0,.52,-1.09,.095,.49,.10);
    box(0x7ab3a4,0,.83,-1.09,1.43,.52,.11);
    const label=new THREE.Mesh(new THREE.PlaneGeometry(1.37,.47),signArt);
    label.position.set(0,.83,-1.032);
    tray.add(label);
    const mess=new THREE.Group();
    mess.position.set(0,.22,-.04);
    tray.add(mess);
    for(const [x,y,z,w,h,d,col] of [
      [0,.073,0,.25,.100,.21,0x946044],
      [-.014,.172,0,.19,.079,.16,0xa06b4c],
      [.020,.246,-.012,.12,.077,.105,0xa46c50],
      [.06,.300,-.02,.061,.064,.066,0xad7859]
    ])ball(mess,col,x,y,z,w,h,d);
    ball(mess,0x3d2b34,-.065,.15,.155,.024,.027,.014);
    ball(mess,0x3d2b34,.065,.15,.155,.024,.027,.014);
    mess.visible=false;
    return {cans,mess};
  }

  function create(scene,part,ball,cube) {
    const {cans,mess}=createScene(scene,part,ball,cube);
    const mealCount=document.querySelector('#meal-count');
    const eat=document.querySelector('#eat-tuna');
    const use=document.querySelector('#use-litter');
    const local={cooldowns:new Map(),pileAt:null,count:0};
    try{local.count=Math.max(0,parseInt(localStorage.getItem(practiceKey),10)||0);}catch{}
    let shared;
    let send=()=>false;
    let selected;
    let nearTray=false;
    let controlsBlocked=false;
    let pendingUntil=0;
    const actions=new Map();
    const current=()=>shared??local;

    function display() {
      const {count}=current();
      const unlocked=count>=litter.meals;
      mealCount.textContent=(shared?'':'연습 · ')+'참치 '+count+'개'+(unlocked?' · 화장실 사용 가능':' / '+litter.meals+'개');
      mealCount.toggleAttribute('data-unlocked',unlocked);
      mealCount.title=shared?'서버에 저장되는 내 식사 횟수':'개인 연습의 식사 횟수';
    }
    display();

    function start(id,kind,time) {
      actions.set(id,{kind,began:time});
    }
    function get(id,now) {
      const action=actions.get(id);
      if(action&&now-action.began<careDurations[action.kind])return action;
      if(action)actions.delete(id);
    }
    function request(type,extra={}) {
      if(Date.now()<pendingUntil||!send({type,...extra}))return;
      pendingUntil=Date.now()+1200;
    }
    eat.addEventListener('click',()=>{
      if(!selected||controlsBlocked||eat.disabled)return;
      if(shared){request('eat-tuna',{id:selected.id});return;}
      const now=Date.now();
      if((local.cooldowns.get(selected.id)??0)>now)return;
      local.cooldowns.set(selected.id,now+tunaRespawnMs);
      local.count++;
      try{localStorage.setItem(practiceKey,String(local.count));}catch{}
      start('local','eat',now);
      display();
    });
    use.addEventListener('click',()=>{
      if(!nearTray||controlsBlocked||use.disabled)return;
      if(shared){request('use-litter');return;}
      const now=Date.now();
      start('local','litter',now);
      local.pileAt=now+litter.dropMs;
      local.count=0;
      try{localStorage.setItem(practiceKey,'0');}catch{}
      display();
    });
    function event(data,ownId) {
      const now=Date.now();
      if(data.type==='food-state') {
        shared={
          count:data.meals,
          cooldowns:new Map(data.cooldowns.map(([id,wait])=>[id,now+wait])),
          pileAt:data.pileIn===null?null:now+data.pileIn
        };
        actions.delete('local');
        display();
      } else if(data.type==='disconnected') {
        shared=undefined;
        pendingUntil=0;
        actions.clear();
        display();
      } else if(shared&&data.type==='meal-count') {
        shared.count=data.meals;
        display();
      } else if(shared&&data.type==='tuna-eaten') {
        shared.cooldowns.set(data.id,now+data.wait);
        start(data.peerId,'eat',now);
        if(data.peerId===ownId)pendingUntil=0;
      } else if(shared&&data.type==='litter-used') {
        shared.pileAt=now+data.pileIn;
        start(data.peerId,'litter',now);
        if(data.peerId===ownId)pendingUntil=0;
      }
    }
    function tick(frameTime,now,x,z,busy) {
      const world=current();
      let distance=1.55;
      selected=undefined;
      for(const {root,spot,index} of cans) {
        root.visible=(world.cooldowns.get(spot.id)??0)<=now;
        if(!root.visible)continue;
        root.position.y=.78+Math.sin(frameTime*.0032+index*.8)*.14;
        root.rotation.y=frameTime*.0006+index;
        root.rotation.z=Math.sin(frameTime*.0018+index)*.13;
        const candidate=Math.hypot(x-spot.x,z-spot.z);
        if(candidate<distance){distance=candidate;selected=spot;}
      }
      mess.visible=world.pileAt!==null&&world.pileAt<=now&&now<world.pileAt+litter.visibleMs;
      if(mess.visible)mess.scale.setScalar(Math.min(1,(now-world.pileAt)/210+.18));
      nearTray=Math.hypot(x-litter.x,z-litter.z)<=litter.radius;
      controlsBlocked=busy||now<pendingUntil;
      eat.hidden=!selected;
      eat.disabled=controlsBlocked;
      use.hidden=!nearTray;
      use.disabled=controlsBlocked||world.count<litter.meals;
      const useText=world.count<litter.meals?'화장실 · 참치 '+world.count+'/5':'화장실 사용하기';
      if(use.textContent!==useText)use.textContent=useText;
    }
    return {connect:fn=>{send=fn;},event,tick,remote:get,
      self:(id,now)=>get(shared?id:'local',now),remove:id=>actions.delete(id)};
  }

  function animate(avatar,action,now) {
    if(!action)return;
    const phase=Math.min(1,(now-action.began)/careDurations[action.kind]);
    const effort=Math.sin(Math.PI*phase);
    if(action.kind==='eat'){
      avatar.head.rotation.x=.22*effort+.14*Math.sin(phase*8*Math.PI)*effort;
      return;
    }
    avatar.body.scale.y=1-.29*effort;
    avatar.body.position.y=-.04*effort+.022*Math.sin(10*Math.PI*phase)*effort;
    avatar.head.rotation.x=-.17*effort;
    avatar.legs.forEach((leg,i)=>{
      leg.rotation.x=(i%2===0?-.57:.38)*effort;
      leg.position.x*=1+.14*effort;
    });
  }
  return {create,animate};
})();
