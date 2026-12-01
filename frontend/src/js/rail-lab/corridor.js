/* The dispatch model uses metres, m/s and whole simulated seconds.
   Each train's nose travels the actual length of its selected track polyline. */
(function (root) {
  'use strict';
  const MID = 12000, END = 42000, GRID = 25, EXTENT = 500;
  const ENTRY = MID - 1150, IN_LOOP = MID - 640, EXIT = MID + 560, MERGE = MID + 1070;
  const GAP = 140, DWELL = 180, BRAKE = .8;
  const stations = [
    { name: 'Balotra', hindi: 'बालोतरा', code: 'BLT', km: 0 },
    { name: 'Maru Road', hindi: 'मरु रोड', code: 'MRD', km: MID },
    { name: 'Thar Junction', hindi: 'थार जंक्शन', code: 'THJ', km: END }
  ];
  const services = [
    { id: 'local', name: 'Heritage Local', tag: 'L', color: '#ffc076', speed: 54, min: 30, max: 85, depart: 0, accel: .42, length: 89 },
    { id: 'fast', name: 'Desert Superfast', tag: 'S', color: '#77cbd4', speed: 105, min: 60, max: 145, depart: 480, accel: .62, length: 103 },
    { id: 'premium', name: 'Thar Premium', tag: 'P', color: '#c6a8ff', speed: 135, min: 75, max: 165, depart: 660, accel: .76, length: 119 }
  ];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  function smooth(a, b, x) {
    const u = clamp((x-a)/(b-a), 0, 1);
    return u*u*(3-2*u);
  }
  function lateral(k, id, loop) {
    const platform = [9, 0, -9][id];
    return platform * (1-smooth(240, 850, k) + smooth(END-1000, END-400, k))
      + (loop && id===0 ? 10*(smooth(ENTRY,IN_LOOP,k)-smooth(EXIT,MERGE,k)) : 0);
  }
  const spine = [{x:-EXTENT, z:0, heading:0}];
  for(let k=-EXTENT+GRID;k<=END+EXTENT;k+=GRID){
    const mid=k-GRID/2;
    const bend = (a,b)=>smooth(a,a+1300,mid)*(1-smooth(b-1300,b,mid));
    const heading=.29*bend(1000,10300)*Math.sin(mid/2050)+.36*bend(14000,40400)*Math.sin(mid/3550);
    const prev=spine[spine.length-1];
    spine.push({x:prev.x+GRID*Math.cos(heading),z:prev.z+GRID*Math.sin(heading),heading});
  }
  class Route {
    constructor(id,loop) {
      this.id=id;this.loop=loop;
      this.nodes=spine.map((p,i)=>{
        const k=i*GRID-EXTENT, side=lateral(k,id,loop);
        return {x:p.x-Math.sin(p.heading)*side,z:p.z+Math.cos(p.heading)*side,s:0};
      });
      for(let i=1;i<this.nodes.length;i++){
        const a=this.nodes[i-1],b=this.nodes[i];b.s=a.s+Math.hypot(b.x-a.x,b.z-a.z);
      }
      const origin=this.nodes[EXTENT/GRID].s;
      for(const n of this.nodes)n.s-=origin;
    }
    at(k) {
      const f=clamp((k+EXTENT)/GRID,0,this.nodes.length-1);
      const i=Math.min(Math.floor(f),this.nodes.length-2),a=this.nodes[i],b=this.nodes[i+1],u=f-i;
      return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,yaw:Math.atan2(a.z-b.z,b.x-a.x)};
    }
    distance(k) {
      const f=clamp((k+EXTENT)/GRID,0,this.nodes.length-1),i=Math.min(Math.floor(f),this.nodes.length-2);
      return this.nodes[i].s+(this.nodes[i+1].s-this.nodes[i].s)*(f-i);
    }
    chainage(s) {
      const n=this.nodes;
      let i=clamp(Math.floor((s+EXTENT)/GRID),0,n.length-2);
      while(i>0 && n[i].s>s)i--;
      while(i<n.length-2 && n[i+1].s<s)i++;
      return (i+clamp((s-n[i].s)/(n[i+1].s-n[i].s),0,1))*GRID-EXTENT;
    }
  }
  const mainRoutes=services.map((_,i)=>new Route(i,false));
  const loopRoute=new Route(0,true);
  const tracksFor=plan=>plan==='loop'?[loopRoute,mainRoutes[1],mainRoutes[2]]:mainRoutes;
  class Dispatch {
    constructor(plan='loop', speeds=services.map(s=>s.speed), restriction=false) {
      this.plan=plan; this.routes=tracksFor(plan); this.time=0;this.restriction=restriction;
      this.speeds=speeds.slice();this.events=[];this.record=true;
      this.trains=services.map(()=>({s:0,k:0,v:0,state:'origin',arrB:null,depB:null,arrC:null,depA:null,pass:null,loopEntry:null}));
    }
    copy(){
      const other=new Dispatch(this.plan,this.speeds,this.restriction);
      other.time=this.time;other.trains=this.trains.map(t=>({...t}));other.record=false;
      return other;
    }
    event(i,text){if(this.record)this.events.push({time:this.time,i,text});}
    get complete(){return this.trains.every(t=>t.arrC!==null);}
    setSpeed(i,value) {
      if(services[i] && Number.isFinite(value))this.speeds[i]=clamp(value,services[i].min,services[i].max);
    }
    // The local's whole consist must fit in the loop before a main-line train can pass.
    separated(i,j) {
      if(this.plan!=='loop'||(i!==0&&j!==0))return false;
      const local=this.trains[0];
      return local.k-services[0].length>=IN_LOOP && local.k<=EXIT && local.depB===null;
    }
    clearance(i) {
      const t=this.trains[i],route=this.routes[i];let limit=Infinity,leadSpeed=0;
      for(let j=0;j<this.trains.length;j++){
        if(i===j)continue;
        const lead=this.trains[j];
        if(lead.depA===null || lead.k<=t.k || this.separated(i,j))continue;
        if(lead.k-services[j].length>END-400)continue; // nose and rear on separate terminal roads
        const stop=route.distance(lead.k-services[j].length-GAP);
        if(stop<limit){limit=stop;leadSpeed=lead.v;}
      }
      return {limit,leadSpeed};
    }
    tick(){
      if(this.complete)return;
      this.time++;
      for(let i=0;i<services.length;i++){
        const t=this.trains[i];this.advance(i);
        if(i===0 && this.plan==='loop' && t.loopEntry===null && t.k>=ENTRY){
          t.loopEntry=this.time;this.event(i,'Took the Maru passing loop');
        }
        if(i>0 && this.plan==='loop' && t.pass===null && t.k>=ENTRY && t.k>=this.trains[0].k){
          t.pass=this.time;this.event(i,'Overtook the local at Maru Road');
        }
      }
    }
    advance(i) {
      const t=this.trains[i],service=services[i],route=this.routes[i];
      if(t.arrC!==null)return;
      if(t.depA===null){
        if(this.time-1<service.depart || (i>0 && this.trains[i-1].k<1000+GAP))return;
        t.depA=this.time-1;t.state='running';
        if(this.record)this.events.push({time:t.depA,i,text:'Departed Balotra'});
      }
      if(i===0 && t.arrB!==null && t.depB===null){
        if(this.time-1<t.arrB+DWELL){t.state='dwell';return;}
        if(this.plan==='loop' && this.trains.slice(1).some((e,j)=>e.k-services[j+1].length<MERGE+GAP)){
          if(t.state!=='loop hold')this.event(i,'Loop held for express traffic');
          t.state='loop hold';return;
        }
        t.depB=this.time-1;t.state='running';if(this.record)this.events.push({time:t.depB,i,text:'Departed Maru Road'});
      }
      const scheduledStop=i===0&&t.arrB===null?route.distance(MID):route.distance(END);
      const {limit,leadSpeed}=this.clearance(i);
      const remaining=Math.max(0,scheduledStop-t.s);
      // Plan one second of reaction before service braking. Clamp only at the physical authority.
      const safeSpeed=(gap,exitSpeed)=>Math.max(0,Math.sqrt(BRAKE*BRAKE+exitSpeed*exitSpeed+2*BRAKE*Math.max(0,gap))-BRAKE);
      let target=Math.min(this.speeds[i]/3.6,safeSpeed(remaining,0));
      if(this.restriction && t.k<22000){
        const cap=55/3.6;
        target=Math.min(target,t.k>=18000?cap:safeSpeed(route.distance(18000)-t.s,cap));
      }
      const follow=safeSpeed(limit-t.s,leadSpeed);
      t.state=follow+.04<target?'following':'running';
      target=Math.min(target,follow);
      const next=clamp(target,Math.max(0,t.v-BRAKE),t.v+service.accel);
      const advance=Math.min(remaining,Math.max(0,limit-t.s),(next+t.v)/2);
      t.v=advance+.0001<(next+t.v)/2?Math.min(next,advance):next;
      t.s+=advance;
      // Landing tolerance is sub-millimetre and handles the asymptotic final braking step.
      if(scheduledStop-t.s<.001){t.s=scheduledStop;t.v=0;}
      t.k=route.chainage(t.s);
      if(t.arrB===null && t.s>=route.distance(MID)){
        t.arrB=this.time;
        if(i===0){t.state='dwell';this.event(i,this.plan==='loop'?'Arrived on the Maru loop':'Maru Road platform stop');}
        else {t.depB=this.time;this.event(i,'Passed Maru Road on the main');}
      }
      if(t.s>=route.distance(END)){
        t.arrC=this.time;t.state='arrived';this.event(i,'Arrived at Thar Junction');
      }
    }
    forecast(){
      const future=this.copy();
      while(!future.complete && future.time<this.time+18000)future.tick();
      if(!future.complete)throw Error('Corridor forecast failed to clear all three trains.');
      return future.trains.map(t=>({b:t.arrB,c:t.arrC,departure:t.depB,pass:t.pass,loopEntry:t.loopEntry}));
    }
  }
  class Session {
    constructor(plan='loop',speeds,restriction=false){
      this.live=new Dispatch(plan,speeds,restriction);
      this.other=new Dispatch(plan==='loop'?'main':'loop',speeds,restriction);
      this.predict();
    }
    predict(){this.eta=this.live.forecast();this.otherEta=this.other.forecast();}
    tick(){this.live.tick();this.other.tick();}
    speed(i,v){this.live.setSpeed(i,v);this.other.setSpeed(i,v);this.predict();}
    restrict(enabled){this.live.restriction=enabled;this.other.restriction=enabled;this.predict();}
    saving(i){
      const diff=this.otherEta[i].c-this.eta[i].c;
      return this.live.plan==='loop'?diff:-diff;
    }
  }
  const api={services,stations,MID,END,ENTRY,IN_LOOP,EXIT,MERGE,GAP,DWELL,mainRoutes,loopRoute,lateral,Dispatch,Session};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.RailCorridor=api;
})(globalThis);
