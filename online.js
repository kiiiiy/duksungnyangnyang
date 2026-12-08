function connectCampus(onSnapshot,onStatus,readPose,onWelcome,onSocial,registration) {
  const configured = window.CAMPUS_WS_URL?.trim();
  const local = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const endpoint = configured || (local && location.protocol === 'http:' ? 'ws://' + location.host + '/ws' : '');
  if (!endpoint || (location.protocol === 'https:' && !endpoint.startsWith('wss://'))) {
    onStatus('오프라인 산책');
    return ()=>false;
  }

  let attempts=0;
  let socket;
  let timer;
  let reconnect;
  let stopped=false;
  let id;
  let supportsSocial=false;
  let roomId;
  const page=new URL(location.href);
  const requestedRoom=Number(page.searchParams.get('room'));
  if(Number.isSafeInteger(requestedRoom)&&requestedRoom>0)roomId=requestedRoom;
  function send(message) {
    if(!supportsSocial||socket?.readyState!==WebSocket.OPEN||socket.bufferedAmount>=16384)return false;
    socket.send(JSON.stringify(message));
    return true;
  }
  function start() {
    if (stopped) return;
    onStatus(attempts ? '다시 연결 중' : '서버 연결 중');
    try {
      const target=new URL(endpoint);
      if(roomId)target.searchParams.set('room',String(roomId));
      socket=new WebSocket(target);
    }
    catch { onStatus('서버 주소 확인 필요'); return; }
    const connectionTimeout=setTimeout(()=>socket.close(),15000);
    socket.onopen=()=> {
      clearTimeout(connectionTimeout);
      timer=setInterval(()=>{
        if (socket.readyState===WebSocket.OPEN && socket.bufferedAmount < 16384) {
          socket.send(JSON.stringify({type:'pose',...readPose()}));
        }
      },100);
    };
    socket.onmessage=event=>{
      let data;
      try { data=JSON.parse(event.data); } catch { return; }
      if (data.type==='welcome') {
        id=data.id;
        attempts=0;
        if(Number.isSafeInteger(data.roomId)&&data.roomId>0) {
          roomId=data.roomId;
          page.searchParams.set('room',String(roomId));
          history.replaceState(history.state,'',page);
        }
        // The client can also join a server that has not been upgraded yet.
        const offset=parseInt(id.slice(0,8),16)/0x100000000;
        onWelcome(data.spawn??{x:-16+8*offset,z:21});
        supportsSocial=data.features>=1;
        if(supportsSocial)send({type:'hello',...registration()});
        else onSocial({type:'unsupported'});
      }
      if (data.type==='snapshot' && id && Array.isArray(data.players)) {
        onSnapshot(data.players.filter(p=>p.id!==id));
        onStatus(roomId?roomId+'번 방 · '+data.players.length+'/30명':'온라인 '+data.players.length+'명');
      } else if(id&&supportsSocial&&data.type!=='welcome')onSocial(data,id);
    };
    socket.onclose=()=>{
      clearTimeout(connectionTimeout);
      clearInterval(timer);
      id=undefined;
      supportsSocial=false;
      onSocial({type:'disconnected'});
      onSnapshot([]);
      if (stopped) return;
      onStatus('서버 연결 끊김 · 산책 가능');
      const delay=Math.min(12000,1000*2**attempts);
      attempts+=1;
      reconnect=setTimeout(start,delay);
    };
  }
  addEventListener('pagehide',()=>{
    stopped=true;
    clearTimeout(reconnect);
    clearInterval(timer);
    socket?.close();
  });
  addEventListener('pageshow',event=>{
    if(event.persisted){stopped=false;start();}
  });
  start();
  return send;
}
