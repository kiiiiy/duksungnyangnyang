const CAMPUS_PHOTOS=(()=>{
  const duration=3650;
  const kinds={loaf:'식빵 굽기',roll:'뒹굴기'};
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const shutterTime={loaf:0.56,roll:0.46};

  function resetAvatar(avatar) {
    const {body,legs}=avatar;
    body.position.x=0;
    body.rotation.z=0;
    body.scale.y=1;
    legs.forEach((leg,i)=>{leg.position.x=i<2?-0.16:0.16;});
  }

  function poseAvatar(avatar,kind,phase) {
    const {body,head,legs}=avatar;
    if(kind==='loaf') {
      const tuck=smooth(phase/0.23)*(1-smooth((phase-0.80)/0.20));
      body.scale.y=1-0.38*tuck;
      body.position.y=-0.014*tuck;
      head.rotation.x=0.10*tuck;
      legs.forEach((leg,i)=>{
        leg.position.x*=1-0.48*tuck;
        leg.rotation.x=(i%2===0?-0.97:1.08)*tuck;
      });
      return;
    }
    const rolling=smooth((phase-0.12)/0.70);
    const angle=rolling*Math.PI*2;
    const curl=Math.sin(Math.PI*rolling);
    body.rotation.z=angle;
    body.position.x=0.36*Math.sin(angle)+curl*0.23;
    body.position.y=0.36*(1-Math.cos(angle))+curl*0.07;
    head.rotation.x=0.18*curl;
    legs.forEach((leg,i)=>{leg.rotation.x=(i%2===0?0.55:-0.68)*curl;});
  }

  function createPhotographers(scene,part,ball,cube) {
    const people=new Map();
    const cylinder=new THREE.CylinderGeometry(1,1,1,12);
    const axis=new THREE.Vector3(0,1,0);
    const delta=new THREE.Vector3();
    const offsets=[[1.65,1.0],[-1.75,0.95],[1.9,-0.55],[-1.9,-0.45],[0.6,1.9],[-0.45,-1.9],
      [1.1,0],[-1.1,0],[0,1.1],[0,-1.1]];
    const badgeCanvas=document.createElement('canvas');
    badgeCanvas.width=280;
    badgeCanvas.height=130;
    const ink=badgeCanvas.getContext('2d');
    ink.fillStyle='#f7e4bf';
    ink.textAlign='center';
    ink.font='bold 48px sans-serif';
    ink.fillText('덕성여대',140,60);
    ink.font='bold 20px sans-serif';
    ink.fillText('DUKSUNG',140,96);
    const badge=new THREE.CanvasTexture(badgeCanvas);
    badge.colorSpace=THREE.SRGBColorSpace;
    const badgeGeometry=new THREE.PlaneGeometry(0.50,0.24);
    const badgeMaterial=new THREE.MeshBasicMaterial({map:badge,transparent:true,depthWrite:false});

    function segment(mesh,start,end,radius) {
      delta.subVectors(end,start);
      mesh.position.copy(start).lerp(end,0.5);
      mesh.scale.set(radius,delta.length(),radius);
      mesh.quaternion.setFromUnitVectors(axis,delta.normalize());
    }

    function create() {
      const root=new THREE.Group();
      root.visible=false;
      scene.add(root);
      const skin=0xe9b797, hair=0x382b33, jacket=0x842e48, cream=0xf1debb, pants=0x394554;
      const box=(parent,color,x,y,z,w,h,d)=>part(parent,cube,color,x,y,z,w,h,d);
      for(const side of [-1,1]) {
        ball(root,pants,side*0.124,0.39,0,0.105,0.34,0.115);
        ball(root,0xfff0dc,side*0.124,0.092,0.066,0.104,0.092,0.177);
        box(root,0x544b58,side*0.124,0.036,0.066,0.19,0.054,0.28);
      }
      ball(root,jacket,0,0.97,0,0.265,0.345,0.164);
      ball(root,cream,0,1.274,0.007,0.157,0.06,0.11);
      box(root,0x512238,0,0.718,0.00,0.384,0.052,0.23);
      box(root,0xf5dfaf,0,1.014,0.152,0.018,0.45,0.034);
      for(const side of [-1,1]) {
        const pocket=box(root,0xf3dab2,side*0.135,0.89,0.131,0.094,0.019,0.016);
        pocket.rotation.z=side*0.36;
      }
      const logo=new THREE.Mesh(badgeGeometry,badgeMaterial);
      logo.position.set(0,1.028,-0.166);
      logo.rotation.y=Math.PI;
      root.add(logo);
      ball(root,skin,0,1.32,0,0.085,0.12,0.08);

      const head=new THREE.Group();
      root.add(head);
      head.position.y=1.57;
      ball(head,hair,0,0.036,-0.063,0.228,0.251,0.205);
      ball(head,hair,0,-0.095,-0.127,0.213,0.244,0.112);
      ball(head,skin,0,0.015,0.045,0.192,0.211,0.16);
      for(const side of [-1,1]) {
        ball(head,hair,side*0.178,-0.085,-0.034,0.063,0.218,0.099);
        ball(head,0x322732,side*0.068,0.012,0.184,0.019,0.03,0.013);
        ball(head,0xe4999f,side*0.122,-0.034,0.170,0.031,0.016,0.011);
      }
      const fringe=ball(head,hair,-0.066,0.151,0.098,0.139,0.079,0.123);
      fringe.rotation.z=0.39;
      ball(head,0x9e5860,0,-0.069,0.179,0.026,0.009,0.009);

      const phone=new THREE.Group();
      root.add(phone);
      box(phone,0x252e3b,0,0,0,0.239,0.125,0.041);
      box(phone,0x71899c,0,-0.003,-0.024,0.21,0.096,0.009);
      ball(phone,0x141824,0.077,0.022,0.025,0.027,0.027,0.008);
      ball(phone,0xb1d2d2,0.077,0.022,0.034,0.012,0.012,0.006);
      const spark=ball(phone,0xfff8d0,0.075,0.025,0.08,0.03,0.03,0.03);
      spark.visible=false;
      const arms=[-1,1].map(side=>({
        shoulder:new THREE.Vector3(side*0.229,1.19,0),
        elbow:new THREE.Vector3(),
        wrist:new THREE.Vector3(),
        upper:part(root,cylinder,cream,0,0,0,1,1,1),
        lower:part(root,cylinder,cream,0,0,0,1,1,1),
        hand:ball(root,skin,0,0,0,0.056,0.065,0.050),
        side
      }));
      return {root,head,phone,spark,arms};
    }
    function spot(x,z) {
      for(const [dx,dz] of offsets){
        const px=x+dx,pz=z+dz;
        if(CAMPUS.open(px,pz)&&CAMPUS.open(px+0.22,pz)&&CAMPUS.open(px-0.22,pz)&&
          CAMPUS.open(px,pz+0.18)&&CAMPUS.open(px,pz-0.18))return {x:px,z:pz};
      }
      return {x,z};
    }
    function place(key,x,z,kind,phase) {
      let actor=people.get(key);
      if(!actor){actor=create();people.set(key,actor);}
      const position=spot(x,z);
      const {root,head,phone,spark,arms}=actor;
      root.visible=true;
      root.position.set(position.x,0.038,position.z);
      root.rotation.y=Math.atan2(x-position.x,z-position.z);
      const lift=smooth((phase-0.07)/0.25)*(1-smooth((phase-0.82)/0.18));
      phone.position.set(0,1.04+lift*0.40,0.27+lift*0.18);
      phone.rotation.x=0.12+lift*0.30;
      head.rotation.x=0.09+lift*0.13;
      for(const arm of arms) {
        arm.elbow.set(arm.side*0.23,1.02+lift*0.12,0.15+lift*0.10);
        arm.wrist.set(arm.side*0.107,phone.position.y-0.01,phone.position.z);
        segment(arm.upper,arm.shoulder,arm.elbow,0.068);
        segment(arm.lower,arm.elbow,arm.wrist,0.057);
        arm.hand.position.copy(arm.wrist);
      }
      const flash=1-Math.min(1,Math.abs(phase-shutterTime[kind])*24);
      spark.visible=flash>0;
      spark.scale.setScalar(0.025+flash*0.075);
      return position;
    }
    function hide(key) {
      const actor=people.get(key);
      if(actor)actor.root.visible=false;
    }
    function remove(key) {
      people.get(key)?.root.removeFromParent();
      people.delete(key);
    }
    return {place,hide,remove};
  }

  function setupCapture(renderFrame,notice) {
    const dialog=document.querySelector('#capture-dialog');
    const preview=document.querySelector('#capture-preview');
    const result=document.querySelector('#capture-result');
    const copy=document.querySelector('#copy-capture');
    const last=document.querySelector('#last-photo');
    let current;
    let staged;
    let previewUrl;
    function capture() {
      return new Promise((resolve,reject)=>{
        try{renderFrame().toBlob(blob=>blob?.size?resolve(blob):reject(Error('Canvas image is empty')),'image/png');}
        catch(error){reject(error);}
      });
    }
    const imageFile=blob=>new File([blob],'deoknyang-'+new Date().toISOString().replace(/[:.]/g,'-')+'.png',{type:'image/png'});
    function show(blob) {
      current=blob;
      if(previewUrl)URL.revokeObjectURL(previewUrl);
      previewUrl=URL.createObjectURL(blob);
      preview.src=previewUrl;
      result.textContent='';
      copy.disabled=!navigator.clipboard?.write||typeof ClipboardItem==='undefined';
      if(!dialog.open)dialog.showModal();
    }
    dialog.addEventListener('close',()=>{
      if(previewUrl)URL.revokeObjectURL(previewUrl);
      previewUrl=undefined;
      preview.removeAttribute('src');
      current=undefined;
    });
    document.querySelector('#capture').addEventListener('click',async()=>{
      try{show(await capture());}
      catch{notice('캡처하지 못했어요. 잠시 후 다시 눌러 주세요.');}
    });
    last.addEventListener('click',()=>{if(staged)show(staged);});
    copy.addEventListener('click',async()=>{
      if(!current)return;
      try{
        await navigator.clipboard.write([new ClipboardItem({'image/png':current})]);
        result.textContent='이미지를 복사했어요.';
      }catch{result.textContent='이 브라우저에서는 이미지 저장을 사용해 주세요.';}
    });
    document.querySelector('#save-capture').addEventListener('click',async()=>{
      if(!current)return;
      const file=imageFile(current);
      const mobile=matchMedia('(pointer: coarse)').matches;
      try{
        if(mobile&&navigator.canShare?.({files:[file]})) {
          await navigator.share({files:[file]});
          result.textContent='사진 앱에 저장하려면 공유 메뉴에서 이미지 저장을 선택해 주세요.';
          return;
        }
        if(!mobile&&window.showSaveFilePicker) {
          const handle=await window.showSaveFilePicker({suggestedName:file.name,types:[{description:'PNG 이미지',accept:{'image/png':['.png']}}]});
          const writer=await handle.createWritable();
          await writer.write(file);
          await writer.close();
          result.textContent='이미지를 저장했어요.';
          return;
        }
      }catch(error){if(error.name==='AbortError')return;}
      const url=URL.createObjectURL(file);
      const anchor=document.createElement('a');
      anchor.href=url;
      anchor.download=file.name;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(()=>URL.revokeObjectURL(url),12000);
      result.textContent=mobile?'이미지 다운로드를 시작했어요. 파일 앱에서 열 수 있어요.':'이미지 다운로드를 시작했어요.';
    });
    return {
      remember(){
        capture().then(blob=>{staged=blob;last.hidden=false;}).catch(()=>{});
      },
      clear(){staged=undefined;last.hidden=true;}
    };
  }

  return {duration,kinds,shutterTime,resetAvatar,poseAvatar,createPhotographers,setupCapture};
})();
