const CAMPUS = (() => {
  const {places,bounds,guestbook} = CAMPUS_DATA;
  const blocks = [];
  const spawn = { x:-12, z:21 };
  const npc = { x:-6.6, z:21 };

  function build(scene) {
    blocks.length = 0;
    const geometries = {
      box:new THREE.BoxGeometry(), tree:new THREE.IcosahedronGeometry(1,1),
      disk:new THREE.CylinderGeometry(1,1,1,32), cone:new THREE.ConeGeometry(1,1,4)
    };
    const batch = new Map();
    const matrix = new THREE.Object3D();
    function shape(kind,color,x,y,z,w,h,d,yaw=0) {
      const key = kind + ':' + color;
      if (!batch.has(key)) batch.set(key,{kind,color,items:[]});
      matrix.position.set(x,y,z);
      matrix.scale.set(w,h,d);
      matrix.rotation.set(0,yaw,0);
      matrix.updateMatrix();
      batch.get(key).items.push(matrix.matrix.clone());
    }
    const box = (...args) => shape('box',...args);
    function road(x1,z1,x2,z2,w) {
      const length = Math.hypot(x2-x1,z2-z1);
      box(0xd5c6a7,(x1+x2)/2,0.035,(z1+z2)/2,w,0.07,length+0.25,Math.atan2(x2-x1,z2-z1));
    }
    box(0x789266,5,-0.86,-7,94,1.48,64);
    box(0xa6bf85,5,-0.06,-7,93.8,0.12,63.8);
    [
      [-39,19,31,19,3.5],[-38,18,-38,-5,3],[-38,-5,-17,-14,3.6],
      [-17,-14,8,-22,3.8],[8,-22,41,-31,4],[41,-31,48,-30,3],
      [-34,13,-10,13,2.8],[-11,13,12,13,2.6],[-10,12,-10,-3,3],
      [-22,13,-22,-12,2.7],[-23,-2,14,-2,3.2],[14,-2,14,-17,3],
      [14,-2,14,13,2.8],[15,15,28,15,2.8],[29,15,32,0,2.6],
      [8,-21,21,-19,3], [26,-18,34,-23,2.7],[-31,20,-8,21,2.4]
    ].forEach(args=>road(...args));
    box(0xa9a69a,-11,0.045,18.15,4.4,0.09,10.7);
    box(0xe4ba58,-11,0.096,21.4,0.07,0.01,3.7);
    const palette = {
      brick:[0xb9694b,0xefe3c8],court:[0xbe7555,0xf2e6ce],
      white:[0xddd9cb,0xf5f0de],stone:[0xa98866,0xe9d9bf],
      glass:[0x598792,0xd4e5da],traditional:[0xe3b66d,0x3a6981]
    };
    function structure(x,z,w,d,h,type) {
      const [wall,roof] = palette[type];
      blocks.push({x,z,w,d});
      box(0xc5ba9e,x,0.12,z,w+0.48,0.24,d+0.48);
      box(wall,x,h/2,z,w,h,d);
      box(roof,x,h+0.09,z,w+0.32,0.18,d+0.32);
      if (type === 'traditional') {
        shape('cone',roof,x,h+0.7,z,w*0.77,1.45,d*0.78,Math.PI/4);
      } else {
        box(roof,x+w*0.19,h+0.34,z,w*0.29,0.49,d*0.43);
      }
      const floors = Math.max(1,Math.floor(h/1.04));
      for (let floor=0;floor<floors;floor++) {
        const y=0.73+floor*1.02;
        for(let i=0;i<Math.floor(w);i++) {
          const a=x-w/2+0.55+i;
          box(0x4c707c,a,y,z+d/2+0.012,0.57,0.55,0.035);
          box(0x6e96a0,a,y,z-d/2-0.012,0.57,0.55,0.035);
        }
        for(let i=0;i<Math.floor(d);i++) {
          const b=z-d/2+0.55+i;
          box(0x628792,x+w/2+0.012,y,b,0.035,0.55,0.57);
          box(0x628792,x-w/2-0.012,y,b,0.035,0.55,0.57);
        }
      }
    }
    function tree(x,z,scale,color) {
      box(0x8c634d,x,0.7*scale,z,0.19*scale,1.4*scale,0.19*scale);
      shape('tree',color,x,1.55*scale,z,0.76*scale,0.81*scale,0.72*scale);
      shape('tree',color,x+0.33*scale,1.42*scale,z,0.59*scale,0.59*scale,0.56*scale);
    }

    function entrance({x,z}) {
      structure(x-4.4,z,4.1,4.4,4.5,'brick');
      structure(x+4.55,z-0.05,4.45,4.7,6.0,'brick');
      const front=z+2.16;
      // The overpass only occupies the upper floors; the roadway stays open below it.
      box(0x874d3b,x,2.95,z,5.3,0.78,4.1);
      box(0xa26750,x,4.2,z,5.6,1.65,3.9);
      box(0x5e8088,x,4.16,front-0.18,5.28,0.62,0.09);
      for(let i=-4;i<=4;i++) box(0x687473,x+i*0.58,4.16,front-0.12,0.045,0.65,0.045);
      for(const y of [2.53,3.38,4.53,5.03]) box(0xd7cbb4,x,y,front-0.04,5.65,0.075,0.22);
      shape('disk',0x53747a,x-0.1,5.37,z-0.33,2.25,0.68,1.45);
      shape('disk',0xdad1bf,x-0.1,5.74,z-0.33,2.38,0.13,1.55);
      for(const side of [-1,1]) {
        box(0xb88568,x+side*2.16,1.24,front-1.0,0.33,2.48,0.35);
        blocks.push({x:x+side*2.16,z:front-1.0,w:0.33,d:0.35});
      }
      const canvas=document.createElement('canvas');
      canvas.width=512;
      canvas.height=72;
      const brush=canvas.getContext('2d');
      brush.fillStyle='#ead3a1';
      brush.font='bold 41px Malgun Gothic, sans-serif';
      brush.textAlign='center';
      brush.textBaseline='middle';
      brush.fillText('덕성여자대학교',256,37);
      const map=new THREE.CanvasTexture(canvas);
      map.colorSpace=THREE.SRGBColorSpace;
      const label=new THREE.Mesh(new THREE.PlaneGeometry(4.1,0.57),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
      label.position.set(x,2.96,z+2.06);
      scene.add(label);
    }

    function guestbookSign() {
      const {x,z}=guestbook;
      for(const offset of [-0.90,0.90]) {
        box(0x654e38,x+offset,0.69,z-0.20,0.19,1.38,0.20);
        blocks.push({x:x+offset,z:z-0.20,w:0.19,d:0.20});
      }
      box(0x765a42,x,1.53,z,2.77,1.04,0.2);
      const canvas=document.createElement('canvas');
      canvas.width=640;
      canvas.height=240;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#fff0cd';
      ctx.fillRect(0,0,640,240);
      ctx.strokeStyle='#be9b72';
      ctx.lineWidth=5;
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(13,13,614,214,25);
      else ctx.rect(13,13,614,214);
      ctx.stroke();
      for(const x of [81,559]) {
        ctx.fillStyle='#c77b73';
        for(const [dx,dy,r] of [[0,17,15],[-16,-3,6],[0,-12,7],[16,-3,6]]) {
          ctx.beginPath();
          ctx.arc(x+dx,115+dy,r,0,Math.PI*2);
          ctx.fill();
        }
      }
      ctx.fillStyle='#6c624d';
      ctx.textAlign='center';
      ctx.font='700 45px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      ctx.fillText('영근터',320,75);
      ctx.fillStyle='#305943';
      ctx.font='900 92px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      ctx.strokeStyle=ctx.fillStyle;
      ctx.lineWidth=1.6;
      ctx.lineJoin='round';
      ctx.strokeText('방명록',320,181);
      ctx.fillText('방명록',320,181);
      const texture=new THREE.CanvasTexture(canvas);
      texture.colorSpace=THREE.SRGBColorSpace;
      const face=new THREE.Mesh(new THREE.PlaneGeometry(2.64,0.96),new THREE.MeshBasicMaterial({map:texture}));
      face.position.set(x,1.53,z+0.102);
      scene.add(face);
    }

    for(const p of places) {
      const {x,z,w,d,h,type}=p;
      if(type==='entrance') {
        entrance(p);
      } else if(type==='court') {
        structure(x,z+d/2-1.1,w,2.2,h,type);
        structure(x,z-d/2+1.1,w,2.2,h,type);
        structure(x-w/2+1.15,z,2.3,d-4.4,h,type);
        structure(x+w/2-1.15,z,2.3,d-4.4,h,type);
        box(0xb8c48c,x,0.03,z,w-4.6,0.06,d-4.4);
      } else if(h) {
        structure(x,z,w,d,h,type);
      } else if(type==='track') {
        shape('disk',0xc1ab8c,x,0.1,z,w/2,0.2,d/2);
        for(let i=0;i<5;i++) {
          const y=0.208+i*0.005;
          shape('disk',i%2?0xb96952:0xf5d5ad,x,y,z,w/2-0.3-i*0.36,0.005,d/2-0.24-i*0.28);
        }
        shape('disk',0x719d55,x,0.25,z,w/2-2.1,0.04,d/2-1.37);
        box(0xf1efcf,x,0.277,z,0.08,0.01,6);
        for (const dir of [-1,1]) {
          box(0xf1efcf,x+dir*5,0.277,z,0.09,0.01,2.3);
          for(const offset of [-1.15,1.15]) box(0xf1efcf,x+dir*6,0.277,z+offset,2,0.01,0.08);
        }
      } else if(type==='field') {
        box(0x7aa553,x,0.08,z,w,0.16,d);
        for(let i=0;i<5;i++) box(0x8fba62,x-w/2+(i+0.5)*w/5,0.165,z,w/11,0.012,d-0.2);
      } else if(type==='park') {
        shape('disk',0x8eab69,x,0.065,z,w/2,0.13,d/2);
        for(let i=0;i<7;i++) {
          const a=i*2.399;
          tree(x+Math.cos(a)*w*0.34,z+Math.sin(a)*d*0.33,0.65+(i%3)*0.21,i%2?0x668f60:0x799b61);
        }
      } else {
        for(const side of [-1,1]) box(0x8f6d59,x+side*1.8,1.1,z,0.4,2.2,0.45);
      }
    }
    guestbookSign();

    for(let i=0;i<37;i++) {
      const x=-39+i*2.32;
      tree(x,-12-(x+39)*0.255,0.7+(i%4)*0.13,i%3?0xe5a7af:0xf0bfbb);
    }
    // The illustration shows a low ridge behind the cherry-tree road.
    for(const [x,z,w,h,d,color] of [
      [-33,-25,8,4,6,0x94ac70],[-22,-29,10,6,7,0x859f65],
      [-10,-30,9,4,7,0x9ab478],[2,-32,7,5,6,0x8ba368],
      [13,-34,8,4,5,0x9cb47a]
    ]) shape('tree',color,x,-0.75,z,w,h,d);
    for(let i=0;i<27;i++) {
      const x=-38+i*3.25;
      if(Math.abs(x+11)<2.65) continue;
      tree(x,23,0.57+(i%3)*0.13,i%4?0x779854:0xb0a662);
    }
    for(const x of [-27,-3,9]) {
      box(0x95684d,x,0.54,19.5,1.7,0.13,0.47);
      box(0x95684d,x,0.82,19.3,1.7,0.29,0.12);
      for(const dx of [-0.57,0.57]) box(0x536057,x+dx,0.24,19.5,0.13,0.48,0.42);
    }
    for(const {kind,color,items} of batch.values()) {
      const mesh=new THREE.InstancedMesh(geometries[kind],new THREE.MeshStandardMaterial({color,roughness:0.92}),items.length);
      items.forEach((m,i)=>mesh.setMatrixAt(i,m));
      mesh.receiveShadow=true;
      mesh.castShadow=color!==0x789266 && color!==0xa6bf85;
      scene.add(mesh);
    }
  }

  function open(x,z) {
    return x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ &&
      !blocks.some(b=>Math.abs(x-b.x)<b.w/2+0.35 && Math.abs(z-b.z)<b.d/2+0.35);
  }
  return {places,build,open,spawn,npc,bounds};
})();
