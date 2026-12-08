function paintCampusCat(ctx,profile,x,y,size) {
  const coat=CAMPUS_DATA.colors[profile.color];
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size,size);
  const fill=(shape,color)=>{
    ctx.beginPath();
    shape();
    ctx.fillStyle=color;
    ctx.fill();
  };
  for(const side of [-1,1]) {
    fill(()=>{ctx.moveTo(side*0.42,-0.17);ctx.lineTo(side*0.39,-0.48);ctx.lineTo(side*0.1,-0.32);ctx.closePath();},coat);
    fill(()=>{ctx.moveTo(side*0.35,-0.23);ctx.lineTo(side*0.33,-0.39);ctx.lineTo(side*0.2,-0.31);ctx.closePath();},'#e8a4a2');
  }
  fill(()=>ctx.ellipse(0,0,0.44,0.34,0,0,Math.PI*2),coat);
  if(profile.design==='patches') {
    fill(()=>ctx.ellipse(-0.23,-0.09,0.16,0.18,-0.4,0,Math.PI*2),'#f8d6a9');
  }
  if(profile.design==='tuxedo') {
    fill(()=>ctx.ellipse(0,0.17,0.26,0.146,0,0,Math.PI*2),'#fff4dc');
  }
  if(profile.design==='tabby') {
    for(const x of [-0.15,0,0.15]) {
      fill(()=>ctx.ellipse(x,-0.23,0.027,0.08,0,0,Math.PI*2),'#564047');
    }
  }
  for(const side of [-1,1]) {
    fill(()=>ctx.ellipse(side*0.16,-0.01,0.039,0.053,0,0,Math.PI*2),'#283239');
  }
  fill(()=>ctx.ellipse(0,0.12,0.044,0.028,0,0,Math.PI*2),'#9c605f');
  ctx.restore();
}

function createSocialUI(onProfile) {
  const node=id=>document.getElementById(id);
  function read(key) {
    try{return localStorage.getItem(key);}catch{return null;}
  }
  function write(key,value) {
    try{localStorage.setItem(key,value);}catch{}
  }
  const profileKey='duksung.profile.v1';
  const tokenKey='duksung.member.v1';
  const saved=read(profileKey);
  let profile;
  try{profile=CAMPUS_DATA.profile(JSON.parse(saved));}catch{profile=CAMPUS_DATA.defaults;}
  const previous=read(tokenKey);
  const token=/^[a-f\d]{32}$/.test(previous??'')?previous:
    Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  write(tokenKey,token);

  const profileDialog=node('profile-dialog');
  const profileName=node('profile-name');
  const profileDesign=node('profile-design');
  const profileColors=node('profile-colors');
  const preview=node('profile-preview').getContext('2d');
  const chatLog=node('chat-log');
  const bookLog=node('guestbook-log');
  const chatInput=node('chat-input');
  const bookInput=node('guestbook-input');
  const bookButton=node('guestbook-open');
  const collectButton=node('collect-button');
  const stampButton=node('stamp-button');
  const greetButton=node('greet-button');
  const notice=node('social-notice');
  const setText=(item,value)=>{if(item.textContent!==value)item.textContent=value;};
  const collected=new Set();
  let unlocked=false;
  let ready=false;
  let send=()=>false;
  let until=0;
  let nextHistoryCleanup=0;
  let currentPlace;
  let currentPeer;
  let nearBook=false;

  for(const [value,title] of Object.entries(CAMPUS_DATA.designs)) {
    const option=document.createElement('option');
    option.value=value;
    option.textContent=title;
    profileDesign.append(option);
  }
  const colorNames={apricot:'살구',cream:'크림',night:'남색',gray:'회청',lilac:'라일락',mint:'민트',rose:'장미',cocoa:'코코아'};
  for(const [value,color] of Object.entries(CAMPUS_DATA.colors)) {
    const label=document.createElement('label');
    const radio=document.createElement('input');
    radio.type='radio';
    radio.name='color';
    radio.value=value;
    radio.setAttribute('aria-label',colorNames[value]);
    const swatch=document.createElement('span');
    swatch.style.backgroundColor=color;
    label.title=colorNames[value];
    label.append(radio,swatch);
    profileColors.append(label);
  }
  function formProfile() {
    return CAMPUS_DATA.profile({name:profileName.value,design:profileDesign.value,
      color:profileColors.querySelector('input:checked')?.value});
  }
  function drawPreview() {
    preview.clearRect(0,0,120,120);
    paintCampusCat(preview,formProfile(),60,69,94);
  }
  function openProfile() {
    profileName.value=profile.name;
    profileDesign.value=profile.design;
    profileColors.querySelector('input[value="'+profile.color+'"]').checked=true;
    drawPreview();
    profileDialog.showModal();
  }
  node('profile-form').addEventListener('input',drawPreview);
  node('profile-form').addEventListener('submit',event=>{
    event.preventDefault();
    profile=formProfile();
    write(profileKey,JSON.stringify(profile));
    onProfile(profile);
    if(ready)send({type:'profile',profile});
    profileDialog.close();
  });
  node('profile-open').addEventListener('click',openProfile);

  for(const button of document.querySelectorAll('[data-close]')) {
    button.addEventListener('click',()=>node(button.dataset.close).close());
  }
  node('collection-open').addEventListener('click',()=>node('collection-dialog').showModal());
  bookButton.addEventListener('click',()=>{if(nearBook)node('guestbook-dialog').showModal();});
  node('chat-toggle').addEventListener('click',event=>{
    const panel=node('chat-panel');
    panel.hidden=!panel.hidden;
    event.currentTarget.setAttribute('aria-expanded',String(!panel.hidden));
    if(!panel.hidden&&ready)chatInput.focus();
  });

  function showNotice(message) {
    setText(notice,message);
    notice.hidden=false;
    until=Date.now()+3300;
  }
  function perform(message) {
    if(!ready||!send(message)){showNotice('서버에 연결되면 사용할 수 있어요.');return false;}
    return true;
  }
  function addEntry(log,entry,max) {
    const row=document.createElement('p');
    row.dataset.expires=String(entry.at+86400000);
    const name=document.createElement('strong');
    name.textContent=entry.name;
    row.append(name,document.createTextNode(' '+entry.text));
    log.append(row);
    while(log.children.length>max)log.firstChild.remove();
    log.scrollTop=log.scrollHeight;
  }
  function submit(form,input,type,max) {
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(type==='book'&&!nearBook)return;
      const text=CAMPUS_DATA.text(input.value,max);
      if(text&&perform({type,text}))input.value='';
    });
  }
  submit(node('chat-form'),chatInput,'chat',120);
  submit(node('guestbook-form'),bookInput,'book',180);

  function setReady(connected) {
    ready=connected;
    chatInput.disabled=bookInput.disabled=!ready;
    node('chat-form').querySelector('button').disabled=!ready;
    node('guestbook-form').querySelector('button').disabled=!ready;
    chatInput.placeholder=ready?'메시지 입력':'서버 채팅 연결 대기';
  }
  function updateProgress(ids,available) {
    collected.clear();
    for(const id of ids)collected.add(id);
    unlocked=available;
    setText(node('stamp-total'),collected.size+'/'+CAMPUS_DATA.places.length);
    const progress=node('stamp-progress');
    progress.max=CAMPUS_DATA.places.length;
    progress.value=collected.size;
    setText(node('collection-status'),unlocked?'도장 아이템 사용 가능 · 찍은 도장은 24시간 표시됩니다.':
      '장소 가까이에서 스탬프를 받아 캠퍼스 도장을 해금하세요.');
    const list=node('collection-list');
    list.replaceChildren();
    for(const place of CAMPUS_DATA.places) {
      const row=document.createElement('li');
      row.classList.toggle('collected',collected.has(place.id));
      row.textContent=(collected.has(place.id)?'✓ ':'')+place.name;
      list.append(row);
    }
  }
  setReady(false);
  updateProgress([],false);

  function actions(x,z,peer,currentPlaceOpen) {
    const now=Date.now();
    if(now>=nextHistoryCleanup) {
      nextHistoryCleanup=now+1000;
      for(const log of [chatLog,bookLog]) {
        for(const row of log.children)if(Number(row.dataset.expires)<=now)row.remove();
      }
    }
    nearBook=CAMPUS_DATA.nearGuestbook(x,z);
    bookButton.hidden=!nearBook;
    currentPlace=ready?CAMPUS_DATA.nearby(x,z,[...collected]):undefined;
    currentPeer=ready?peer:undefined;
    collectButton.hidden=!currentPlace;
    if(currentPlace)setText(collectButton,currentPlace.name+' 스탬프 받기');
    stampButton.hidden=!ready||!unlocked||!currentPlaceOpen;
    greetButton.hidden=!currentPeer;
    if(!notice.hidden&&Date.now()>=until)notice.hidden=true;
  }
  function greet() {
    if(currentPeer)perform({type:'greet',target:currentPeer.id});
  }
  greetButton.addEventListener('click',greet);
  collectButton.addEventListener('click',()=>{if(currentPlace)perform({type:'collect',placeId:currentPlace.id});});
  stampButton.addEventListener('click',()=>perform({type:'stamp'}));

  return {
    profile:()=>profile,token,greet,actions,setReady,
    transport:fn=>{send=fn;},notice:showNotice,progress:updateProgress,
    history(chat,book){
      chatLog.replaceChildren();
      bookLog.replaceChildren();
      for(const entry of chat)addEntry(chatLog,entry,45);
      for(const entry of book)addEntry(bookLog,entry,100);
    },
    chat:entry=>addEntry(chatLog,entry,45),
    book:entry=>addEntry(bookLog,entry,100)
  };
}
