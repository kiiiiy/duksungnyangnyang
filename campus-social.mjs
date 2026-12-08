import { randomUUID } from 'node:crypto';
import './campus-data.js';
import { readState, updateState } from './campus-store.mjs';
import { createCampusFood } from './campus-food.mjs';

const {places,profile,text,nearby,nearGuestbook}=globalThis.CAMPUS_DATA;
const day=24*60*60*1000;

export function createSocial(peers,send,roomId=1) {
  const sessions=new Map();
  const food=createCampusFood(sessions,send);
  let nextExpiry=Infinity;
  const world=state=>state.rooms.find(room=>room.id===roomId);
  const recent=(entries,now)=> (entries??[]).filter(entry=>entry.at+day>now);

  function broadcast(payload) {
    for(const socket of sessions.keys())send(socket,payload);
  }
  function marks() {
    const now=Date.now();
    const active=(world(readState())?.marks??[]).filter(mark=>mark.expires>now);
    nextExpiry=active.reduce((min,mark)=>Math.min(min,mark.expires),Infinity);
    return active;
  }
  function notify(socket,message) {
    send(socket,{type:'notice',message});
  }
  function progress(socket,token) {
    const collected=readState().members[token]??[];
    send(socket,{type:'progress',collected,unlocked:collected.length===places.length});
  }
  function rate(session,key,interval) {
    const now=Date.now();
    if(now-(session.times.get(key)??0)<interval)return false;
    session.times.set(key,now);
    return true;
  }
  async function handle(socket,peer,message) {
    const session=sessions.get(socket);
    if(!session)return;

    if(message.type==='hello') {
      if(typeof message.token!=='string'||!/^[a-f\d]{32}$/.test(message.token)||session.token)return;
      session.token=message.token;
      Object.assign(peer,profile(message.profile));
      const room=world(readState());
      const now=Date.now();
      send(socket,{type:'social',chat:recent(room?.chat,now).slice(-45),book:recent(room?.book,now).slice(-100),marks:publicMarks(marks())});
      progress(socket,session.token);
      food.show(socket,session.token);
      return;
    }
    if(!session.token)return;
    if(message.type==='eat-tuna'||message.type==='use-litter') {
      await food.handle(socket,peer,session,message);
      return;
    }
    if(message.type==='profile'&&rate(session,'profile',400)) {
      Object.assign(peer,profile(message.profile));
      return;
    }

    if(message.type==='chat'&&rate(session,'chat',750)) {
      const body=text(message.text,120);
      if(!body)return;
      const entry={id:randomUUID(),peerId:peer.id,name:peer.name,text:body,at:Date.now()};
      await updateState(state=>{
        const room=world(state);
        room.chat=[...recent(room.chat,entry.at),entry];
      });
      broadcast({type:'chat',entry});
      return;
    }

    if(message.type==='book') {
      if(!nearGuestbook(peer.x,peer.z)) {
        if(rate(session,'book-location',700))notify(socket,'영근터 방명록 표지판 가까이에서 글을 남겨 주세요.');
        return;
      }
      if(!rate(session,'book',2500))return;
      const body=text(message.text,180);
      if(!body)return;
      const entry={id:randomUUID(),name:peer.name,text:body,at:Date.now()};
      await updateState(state=>{const room=world(state);room.book=[...recent(room.book,entry.at),entry];});
      broadcast({type:'book',entry});
      notify(socket,'방명록을 남겼어요.');
      return;
    }

    if(message.type==='collect'&&rate(session,'collect',450)) {
      const {x,z}=peer;
      const result=await updateState(state=>{
        const owned=state.members[session.token]??[];
        const found=nearby(x,z,owned);
        if(!found||found.id!==message.placeId)return false;
        state.members[session.token]=[...owned,found.id];
        return {found,complete:owned.length+1===places.length};
      });
      if(!result){notify(socket,'아직 받지 않은 장소 가까이에서 스탬프를 받아 주세요.');return;}
      for(const [client,info] of sessions)if(info.token===session.token)progress(client,session.token);
      notify(socket,result.complete?'모든 스탬프를 모아 바닥 도장을 받았어요!':result.found.name+' 스탬프를 받았어요.');
      return;
    }

    if(message.type==='stamp'&&rate(session,'stamp',1800)) {
      if(readState().members[session.token]?.length!==places.length) {
        notify(socket,'캠퍼스 스탬프를 모두 모으면 바닥 도장을 사용할 수 있어요.');
        return;
      }
      const now=Date.now();
      const mark={id:randomUUID(),x:peer.x,z:peer.z,expires:now+day,profile:profile(peer),owner:session.token};
      const placed=await updateState(state=>{
        const room=world(state);
        room.marks=room.marks.filter(item=>item.expires>now);
        if(room.marks.length>=160||room.marks.filter(item=>item.owner===session.token).length>=12)return false;
        room.marks.push(mark);
        return true;
      });
      if(!placed){notify(socket,'활성 도장 한도에 도달했어요. 기존 도장이 사라진 뒤 다시 찍을 수 있어요.');return;}
      broadcast({type:'marks',marks:publicMarks(marks())});
      notify(socket,'이 자리에 24시간 동안 남는 도장을 찍었어요.');
      return;
    }

    if(message.type==='greet'&&rate(session,'greet',1300)) {
      const other=[...peers].find(([,candidate])=>candidate.id===message.target);
      if(!other||other[0]===socket||!sessions.get(other[0])?.token)return;
      const [target,friend]=other;
      const friendSession=sessions.get(target);
      const distance=Math.hypot(peer.x-friend.x,peer.z-friend.z);
      const now=Date.now();
      if(distance>3.0||peer.emote||friend.emote||session.careUntil>now||friendSession.careUntil>now||session.greetUntil>now||friendSession.greetUntil>now) {
        notify(socket,'가까이 있는 덕냥이에게 잠시 뒤 다시 인사해 보세요.');
        return;
      }
      session.greetUntil=friendSession.greetUntil=now+1650;
      broadcast({type:'greet',a:{id:peer.id,x:peer.x,z:peer.z},b:{id:friend.id,x:friend.x,z:friend.z}});
    }
  }

  function publicMarks(active) {
    return active.map(({owner,...mark})=>mark);
  }
  function connect(socket) {
    sessions.set(socket,{times:new Map(),token:null,greetUntil:0,careUntil:0,carePending:false});
  }
  function disconnect(socket) {
    sessions.delete(socket);
  }
  const ticker=setInterval(()=>{
    if(Date.now()>=nextExpiry)broadcast({type:'marks',marks:publicMarks(marks())});
  },30000);
  ticker.unref();
  return {connect,disconnect,handle,dispose:()=>clearInterval(ticker)};
}
