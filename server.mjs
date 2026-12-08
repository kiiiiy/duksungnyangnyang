import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { WebSocketServer } from 'ws';
import { createSocial } from './campus-social.mjs';
import { readState, storageMode, updateState } from './campus-store.mjs';

const publicFiles = new Map([
  ['index.html','text/html; charset=utf-8'], ['style.css','text/css; charset=utf-8'],
  ...['main.js','walk.js','campus-data.js','campus.js','social-ui.js','campus-photos.js','campus-care.js','online.js','online-config.js','vendor/three.min.js']
    .map(name => [name,'text/javascript; charset=utf-8'])
]);
const server = createServer(async (req, res) => {
  const path = (req.url ?? '/').split('?')[0];
  if (path === '/health') {
    res.writeHead(200, { 'Content-Type':'application/json' }).end(JSON.stringify({ok:true,features:5,storage:storageMode}));
    return;
  }
  if (path === '/online-config.js' && ['GET','HEAD'].includes(req.method)) {
    res.writeHead(200, { 'Content-Type':'text/javascript; charset=utf-8', 'Cache-Control':'no-store' });
    res.end(req.method === 'HEAD' ? undefined :
      "window.CAMPUS_WS_URL = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';");
    return;
  }
  const file = path === '/' ? 'index.html' : path.slice(1);
  if (!publicFiles.has(file) || !['GET','HEAD'].includes(req.method)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL(file, import.meta.url));
    res.writeHead(200, { 'Content-Type':publicFiles.get(file), 'X-Content-Type-Options':'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(500).end();
  }
});

const sockets = new WebSocketServer({ noServer:true, maxPayload:512, perMessageDeflate:false });
const rooms = new Map();
const day=86400000;
let joining=Promise.resolve();
const allowedOrigins = new Set((process.env.ALLOWED_ORIGINS ?? '').split(',').map(s=>s.trim()).filter(Boolean));
const spawnRows = [21, 22.25, 20.15];
const spawnColumns = [-12, -13.2, -10.8, -14.4, -9.6, -15.6, -8.4, -16.8, -18, -19.2];
const spawns = spawnRows.flatMap(z => spawnColumns.map(x => ({ x,z })));

server.on('upgrade',(req,socket,head) => {
  const origin = req.headers.origin;
  const sameHost = origin === 'http://' + req.headers.host || origin === 'https://' + req.headers.host;
  const url=new URL(req.url,'http://localhost');
  if (url.pathname !== '/ws' || (allowedOrigins.size && !sameHost && !allowedOrigins.has(origin))) {
    socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  const preferred=Number(url.searchParams.get('room'));
  sockets.handleUpgrade(req,socket,head,ws=>{
    ws.on('error',()=>ws.terminate());
    joining=joining.then(async()=>{
      if(ws.readyState!==1)return;
      const id=await allocateRoom(preferred);
      if(ws.readyState!==1)return;
      let room=rooms.get(id);
      if(!room) {
        const peers=new Map();
        room={peers,social:createSocial(peers,send,id)};
        rooms.set(id,room);
      }
      connect(ws,id,room);
    }).catch(error=>{
      console.error('Room admission failed:',error);
      ws.close(1013,'Try again');
    });
  });
});

function send(socket, payload) {
  if (socket.readyState === 1 && socket.bufferedAmount < 128_000) socket.send(JSON.stringify(payload));
}

function allocateRoom(preferred) {
  return updateState(state=>{
    const now=Date.now();
    state.rooms=state.rooms.filter(room=>room.expires>now||rooms.get(room.id)?.peers.size);
    const available=room=>(rooms.get(room.id)?.peers.size??0)<spawns.length;
    let room=state.rooms.find(item=>item.id===preferred&&available(item))??state.rooms.find(available);
    if(!room) {
      room={id:state.nextRoom++,chat:[],book:[],marks:[]};
      state.rooms.push(room);
    }
    room.expires=now+day;
    return room.id;
  });
}

function connect(socket,roomId,{peers,social}) {
  const id = randomUUID();
  const occupied = new Set([...peers.keys()].map(client => client.spawn));
  const spawn = spawns.find(point => !occupied.has(point));
  socket.spawn = spawn;
  const peer = { id, name:'덕냥이 ' + id.slice(0,4).toUpperCase(), ...spawn, yaw:Math.PI/2, pitch:0, moving:false };
  peers.set(socket,peer);
  social.connect(socket);
  send(socket,{ type:'welcome', id, spawn, features:5, roomId, capacity:spawns.length });
  let lastUpdate = 0;
  socket.alive = true;
  socket.on('pong',()=>{socket.alive=true;});
  socket.on('close',()=>{
    peers.delete(socket);
    social.disconnect(socket);
    if(peers.size)return;
    social.dispose();
    rooms.delete(roomId);
    updateState(state=>{
      const saved=state.rooms.find(room=>room.id===roomId);
      if(saved)saved.expires=Date.now()+day;
    }).catch(error=>console.error('Room retention update failed:',error));
  });
  socket.on('message',(data,binary) => {
    if(binary)return;
    let message;
    try { message = JSON.parse(data.toString()); } catch { return; }
    if(!message||typeof message.type!=='string')return;
    if(message.type!=='pose') {
      social.handle(socket,peer,message).catch(error=>{
        console.error('Social action failed:',error);
        send(socket,{type:'notice',message:'서버에 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.'});
      });
      return;
    }
    const now=Date.now();
    if(now-lastUpdate<65)return;
    lastUpdate=now;
    const { x,z,yaw,pitch,moving } = message;
    if (![x,z,yaw,pitch].every(Number.isFinite) ||
        x < -40 || x > 50 || z < -37 || z > 23 ||
        Math.abs(yaw) > Math.PI * 4 || pitch < 0 || pitch > 0.65) return;
    Object.assign(peer,{ x,z,yaw,pitch,moving:moving===true });
    const emote=['loaf','roll'].includes(message.emote)?message.emote:null;
    if(peer.emote!==emote) {
      peer.emote=emote;
      peer.emoteAt=emote?now:null;
    }
  });
}

setInterval(() => {
  for(const {peers} of rooms.values()) {
    const snapshot = { type:'snapshot', players:[...peers.values()] };
    for (const socket of peers.keys()) send(socket,snapshot);
  }
},100).unref();
setInterval(() => {
  for (const socket of sockets.clients) {
    if(socket.alive===undefined)continue;
    if (!socket.alive) { socket.terminate(); continue; }
    socket.alive=false;
    socket.ping();
  }
},25_000).unref();

setInterval(()=>{
  const now=Date.now();
  if(!readState().rooms.some(room=>room.expires<=now||rooms.has(room.id)||
    room.chat?.some(entry=>entry.at+day<=now)||room.book.some(entry=>entry.at+day<=now)||
    room.marks.some(mark=>mark.expires<=now)))return;
  updateState(state=>{
    state.rooms=state.rooms.filter(room=>{
      if(rooms.has(room.id))room.expires=now+day;
      if(room.chat)room.chat=room.chat.filter(entry=>entry.at+day>now);
      room.book=room.book.filter(entry=>entry.at+day>now);
      room.marks=room.marks.filter(mark=>mark.expires>now);
      return room.expires>now;
    });
  }).catch(error=>console.error('Room cleanup failed:',error));
},60_000).unref();

const port = Number(process.env.PORT || 8080);
server.listen(port,'0.0.0.0',()=>console.log('Campus available on port ' + port));
