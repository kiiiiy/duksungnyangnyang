import {readState,updateState} from './campus-store.mjs';
import './campus-data.js';

const {tuna,litter,tunaRespawnMs,careDurations}=globalThis.CAMPUS_DATA;
const reach=1.85;

export function createCampusFood(sessions,send) {
  const takenUntil=new Map();
  const reserved=new Set();
  let pileAt=null;
  let litterBusyUntil=0;
  let litterPending=false;

  function broadcast(payload) {
    for(const [client,session] of sessions)if(session.token)send(client,payload);
  }
  function meals(token) {
    return readState().meals?.[token]??0;
  }
  function show(socket,token) {
    const now=Date.now();
    send(socket,{
      type:'food-state',meals:meals(token),
      cooldowns:[...takenUntil].filter(([,until])=>until>now).map(([id,until])=>[id,until-now]),
      pileIn:pileAt===null||now>=pileAt+litter.visibleMs?null:pileAt-now
    });
  }
  function notice(socket,message) {
    send(socket,{type:'notice',message});
  }
  function updateMealDisplay(token,count) {
    for(const [client,info] of sessions)if(info.token===token)send(client,{type:'meal-count',meals:count});
  }
  async function handle(socket,peer,session,message) {
    const now=Date.now();
    if(session.carePending||session.careUntil>now||session.greetUntil>now||peer.emote)return;
    if(message.type==='eat-tuna') {
      const can=tuna.find(item=>item.id===message.id);
      if(!can||Math.hypot(peer.x-can.x,peer.z-can.z)>reach)return;
      if(reserved.has(can.id)||(takenUntil.get(can.id)??0)>now) {
        notice(socket,'다른 덕냥이가 먹었어요. 잠시 뒤 다시 나타나요.');
        return;
      }
      reserved.add(can.id);
      session.carePending=true;
      try {
        const count=await updateState(state=>{
          const counters=state.meals ??= {};
          counters[session.token]=(counters[session.token]??0)+1;
          return counters[session.token];
        });
        const taken=Date.now();
        takenUntil.set(can.id,taken+tunaRespawnMs);
        session.careUntil=taken+careDurations.eat;
        broadcast({type:'tuna-eaten',id:can.id,wait:tunaRespawnMs,peerId:peer.id});
        updateMealDisplay(session.token,count);
      } finally {
        reserved.delete(can.id);
        session.carePending=false;
      }
      return;
    }
    if(message.type==='use-litter') {
      if(Math.hypot(peer.x-litter.x,peer.z-litter.z)>litter.radius)return;
      if(meals(session.token)<litter.meals) {
        notice(socket,'참치 5개를 먹으면 화장실을 사용할 수 있어요.');
        return;
      }
      if(litterPending||now<litterBusyUntil) {
        notice(socket,'다른 덕냥이가 사용 중이에요. 잠깐 기다려 주세요.');
        return;
      }
      litterPending=true;
      session.carePending=true;
      try {
        const reset=await updateState(state=>{
          if((state.meals?.[session.token]??0)<litter.meals)return false;
          state.meals[session.token]=0;
          return true;
        });
        if(!reset)return;
        const started=Date.now();
        litterBusyUntil=started+careDurations.litter;
        session.careUntil=litterBusyUntil;
        pileAt=started+litter.dropMs;
        Object.assign(peer,{x:litter.x,z:litter.z,yaw:Math.PI,moving:false});
        broadcast({type:'litter-used',peerId:peer.id,pileIn:litter.dropMs});
        updateMealDisplay(session.token,0);
      } finally {
        litterPending=false;
        session.carePending=false;
      }
    }
  }
  return {show,handle};
}
