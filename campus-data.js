globalThis.CAMPUS_DATA = (() => {
  // Positions are interpreted from the supplied oblique campus illustration.
  const places = [
    [1,'정문·대학본부',-11,17,13,4,6.1,'entrance'],
    [2,'스머프동산',-24,14,7,5,0,'park'],
    [3,'인문사회관',-34,9,10,7,4.8,'brick'],
    [4,'대강의동',-35,1,8,5,4.0,'stone'],
    [5,'차미리사기념관',-28,-7,13,6,4.8,'brick'],
    [6,'도서관',-17,6,13,9,5.1,'court'],
    [7,'학생회관',-8,-7,12,7,4.6,'brick'],
    [8,'민주동산',-5,4,5,6,0,'park'],
    [9,'영근터',5,7,13,8,0,'field'],
    [10,'덕우당',17,12,7,6,2.4,'traditional'],
    [11,'유아교육관',26,10,8,6,4.0,'white'],
    [12,'대운동장',24,-2,20,11,0,'track'],
    [13,'예술관',11,-5,8,6,4.6,'brick'],
    [14,'자연관',1,-15,9,8,5.3,'brick'],
    [15,'비엔나숲',10,-14,8,7,0,'park'],
    [16,'약학관',19,-18,12,6,4.8,'glass'],
    [17,'덕성하나누리관·라온센터',27,-22,9,5,4.0,'glass'],
    [18,'국제관',34,-25,8,6,5.1,'brick'],
    [19,'기숙사 가온Ⅰ·Ⅱ',44,-28,11,6,4.8,'brick'],
    [20,'국제기숙사',39,-34,8,5,5.2,'brick'],
    [21,'후문',-17,-14,4,2,0,'gate']
  ].map(([id,name,x,z,w,d,h,type]) => ({id,name,x,z,w,d,h,type}));
  const bounds = { minX:-40, maxX:50, minZ:-37, maxZ:23 };
  const colors = {
    apricot:'#d78550', cream:'#d8bd82', night:'#44475c', gray:'#8594b9',
    lilac:'#a384bc', mint:'#659d88', rose:'#c78087', cocoa:'#976857'
  };
  const designs = { solid:'단색', tabby:'줄무늬', patches:'얼룩', tuxedo:'턱시도' };
  const defaults = {name:'덕냥이',color:'apricot',design:'tabby'};
  const guestbook = { placeId:9, x:5, z:11, radius:2.5 };
  const tuna = [
    [-14.5,21],[-18.5,20.6],[-23,19],[-29,19],[-35,16],[-39,-2.5],[-22,-2],
    [-17,-14],[-9,12],[5,13.4],[16,18],[30,15],[34,-18],[46,-22]
  ].map(([x,z],i)=>({id:i+1,x,z}));
  const litter = {x:-20.5,z:21.45,radius:1.9,meals:5,dropMs:1350,visibleMs:5000};
  const tunaRespawnMs=5000;
  const careDurations={eat:820,litter:2300};
  function nearGuestbook(x,z) {
    return Math.hypot(x-guestbook.x,z-guestbook.z)<=guestbook.radius;
  }
  function text(value,limit) {
    return typeof value==='string' ? [...value.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/g,' ').trim()].slice(0,limit).join('') : '';
  }
  function profile(value) {
    return {
      name:text(value?.name,18)||defaults.name,
      color:Object.hasOwn(colors,value?.color)?value.color:defaults.color,
      design:Object.hasOwn(designs,value?.design)?value.design:defaults.design
    };
  }
  function nearby(x,z,owned=[]) {
    let closest;
    let minimum=Infinity;
    for(const place of places) {
      if(owned.includes(place.id))continue;
      const dx=Math.max(0,Math.abs(x-place.x)-place.w/2);
      const dz=Math.max(0,Math.abs(z-place.z)-place.d/2);
      const distance=Math.hypot(dx,dz);
      if(distance>3.0 || distance>=minimum)continue;
      closest=place;
      minimum=distance;
    }
    return closest;
  }
  return {places,bounds,colors,designs,defaults,text,profile,nearby,guestbook,nearGuestbook,
    tuna,litter,tunaRespawnMs,careDurations};
})();
