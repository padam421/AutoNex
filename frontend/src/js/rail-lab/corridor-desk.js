(function () {
  'use strict';
  const {Session,services,stations,MID,END,ENTRY,MERGE,lateral}=RailCorridor;
  const $=id=>document.getElementById(id);
  const put=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
  const pad=n=>String(n).padStart(2,'0');
  const duration=n=>pad(Math.floor(Math.max(0,n)/60))+':'+pad(Math.floor(Math.max(0,n)%60));
  function clock(t){const n=8*3600+t;return pad(Math.floor(n/3600)%24)+':'+pad(Math.floor(n/60)%60)+':'+pad(n%60);}
  function km(m){return (Math.max(0,m)/1000).toFixed(2)+' km';}
  const stateNames={origin:'At origin',running:'Running',following:'Following traffic',dwell:'Platform dwell','loop hold':'Held in loop',arrived:'Arrived'};
  let session,selected=0,mode='exterior',whichStation=1,tab='arrivals',playing=false,rate=30;
  let view=null,lost=false,fraction=0,last=0,frameId=0,nextUI=0,logSize=-1;
  const mapStops=[[0,70],[850,144],[ENTRY,312],[MID-640,352],[MID,407],[MID+560,458],[MERGE,497],[END-1000,818],[END-400,858],[END,924]];
  function mapX(k){
    for(let i=1;i<mapStops.length;i++){
      const [q,b]=mapStops[i],[p,a]=mapStops[i-1];
      if(k<=q)return a+(b-a)*Math.max(0,k-p)/(q-p);
    }
    return 924;
  }
  function mapY(k,i,loop){return 58+lateral(k,i,loop)*1.80;}
  function diagram(container){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
    svg.setAttribute('class','route-map');svg.setAttribute('viewBox','0 0 1000 122');svg.setAttribute('aria-label','Three services and station tracks, schematic with expanded junctions');
    function add(name,attrs,parent=svg,content=''){
      const el=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
      if(content)el.textContent=content;parent.append(el);return el;
    }
    function rail(start,end,i,loop,cls){
      const points=[];for(let j=0;j<=80;j++){const k=start+(end-start)*j/80;points.push((j?'L':'M')+mapX(k).toFixed(2)+' '+mapY(k,i,loop).toFixed(2));}
      add('path',{class:'rail '+cls,d:points.join(' ')});
    }
    rail(0,END,1,false,'');rail(ENTRY,MERGE,0,true,'loop');
    for(const i of [0,2]){rail(0,850,i,false,'');rail(END-1000,END,i,false,'');}
    const marks=stations.map(s=>{
      const x=mapX(s.km);
      add('path',{d:'M'+x+' 31 V85',stroke:'#819185','stroke-dasharray':'2 4','stroke-opacity':'.50'});
      add('rect',{x:x-3,y:54.5,width:6,height:7,rx:1,fill:'#d3ceaf'});
      add('text',{x,y:103,'text-anchor':'middle',class:'route-label'},svg,s.name);
      add('text',{x,y:117,'text-anchor':'middle',class:'km'},svg,s.km/1000+' km');
      return x;
    });
    add('text',{x:(marks[0]+marks[1])/2,y:77,'text-anchor':'middle',class:'km'},svg,'12 km');
    add('text',{x:(marks[1]+marks[2])/2,y:77,'text-anchor':'middle',class:'km'},svg,'30 km');
    const pins=services.map((s,i)=>{
      const g=add('g',{class:'train-pin',role:'button',tabindex:0,'aria-label':'Follow '+s.name});
      const line=add('path',{stroke:s.color,'stroke-width':1,fill:'none'},g);
      const dot=add('circle',{r:3.9,fill:s.color,stroke:'#19231d','stroke-width':1.5},g);
      const badge=add('g',{},g);const rect=add('rect',{x:-10,y:-8,width:20,height:16,rx:4,fill:s.color},badge);
      add('text',{x:0,y:4,'text-anchor':'middle'},badge,s.tag);g.addEventListener('click',()=>chooseTrain(i,true));
      g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();chooseTrain(i,true);}});
      return {line,dot,badge,rect};
    });
    container.append(svg);
    return sim=>pins.forEach(({line,dot,badge,rect},i)=>{
      const k=sim.trains[i].k,x=mapX(k),y=mapY(k,i,sim.plan==='loop');
      const bx=x+(i-1)*23,by=13+i*9;
      dot.setAttribute('cx',x);dot.setAttribute('cy',y);
      line.setAttribute('d','M'+x+' '+y+' L'+bx+' '+(by+7));
      badge.setAttribute('transform','translate('+bx+' '+by+')');rect.setAttribute('stroke',selected===i?'#fff0d9':'none');
    });
  }
  const maps=[diagram($('routeMap')),diagram($('largeMap'))];
  function cell(row){return row.insertCell();}
  function serviceCell(row,s,i){
    const c=cell(row),button=document.createElement('button');button.className='service';
    const badge=document.createElement('i'),copy=document.createElement('span'),name=document.createElement('strong'),note=document.createElement('small');
    badge.style.color=s.color;badge.textContent=s.tag;name.textContent=s.name;copy.append(name,note);button.append(badge,copy);c.append(button);
    button.onclick=()=>chooseTrain(i,true);return note;
  }
  const rows=services.map((s,i)=>{
    const row=$('arrivalRows').insertRow(),status=serviceCell(row,s,i);
    const speed=cell(row),next=cell(row),count=cell(row),b=cell(row),c=cell(row);
    const compare=$('compareRows').insertRow();serviceCell(compare,s,i);
    return {row,status,speed,next,count,b,c,main:cell(compare),loop:cell(compare),delta:cell(compare)};
  });
  function chooseTrain(i,follow){
    selected=i;$('train').value=String(i);
    const s=services[i],slider=$('speed');slider.min=s.min;slider.max=s.max;slider.value=session.live.speeds[i];
    put($('minSpeed'),s.min+' km/h');put($('maxSpeed'),s.max+' km/h');
    if(view){view.train=i;view.dirty=true;}
    if(follow&&view&&!lost)setMode('exterior');
    renderUI();
  }
  function setMode(name){
    mode=name;const map=name==='map'||lost||!view;
    $('largeMap').hidden=!map;$('world').hidden=map;$('trainLabels').hidden=map;$('scene').classList.toggle('diagram-view',map);
    $('stationPicker').hidden=map||name!=='station';
    document.querySelectorAll('[data-view]').forEach(e=>{e.setAttribute('aria-pressed',String(e.dataset.view===(map?'map':name)));e.disabled=(lost||!view)&&e.dataset.view!=='map';});
    $('zoomIn').disabled=$('zoomOut').disabled=map;
    if(view&&!map){view.train=selected;view.station=whichStation;view.setMode(name);view.resize();}
    put($('cameraLabel'),map?(lost?'Network · graphics unavailable':'Network diagram'):{exterior:'Exterior camera',driver:'Driver camera',station:'Station camera'}[name]);
    if(session)renderUI();
  }
  function reset(){
    const caps=session?.live.speeds||services.map(s=>s.speed);
    session=new Session($('policy').value,caps,$('restriction').checked);playing=false;fraction=0;last=0;logSize=-1;
    if(view)view.dirty=true;chooseTrain(selected,false);
  }
  function prediction(i){
    const sim=session.live,t=sim.trains[i],route=sim.routes[i],next=t.arrB===null?1:2;
    const time=next===1?session.eta[i].b:(t.arrC??session.eta[i].c);
    return {next,remain:Math.max(0,route.distance(stations[next].km)-t.s),time,left:Math.max(0,time-sim.time)};
  }
  function pendingPass(){return session.eta.findIndex((p,i)=>i>0&&p.pass!==null&&p.pass>session.live.time);}
  function renderUI(){
    const sim=session.live,t=sim.trains[selected],p=prediction(selected),chosen=services[selected];
    put($('state'),sim.complete?'Complete':playing?'Running':sim.time?'Paused':'Ready');
    put($('play'),sim.complete?'↻  Replay':playing?'Ⅱ  Pause run':sim.time?'▶  Resume run':'▶  Start run');
    $('policy').disabled=playing||sim.time>0;
    put($('clock'),clock(sim.time));put($('target'),sim.speeds[selected]);
    const slider=$('speed');slider.style.setProperty('--fill',((slider.value-slider.min)/(slider.max-slider.min)*100)+'%');
    const canWatch=sim.plan==='loop'&&pendingPass()>0;$('watch').disabled=!canWatch;
    $('entry').disabled=sim.plan!=='loop'||sim.trains[0].loopEntry!==null;
    put($('nextStation'),t.arrC!==null?'Arrived · THJ':stations[p.next].name);put($('remaining'),km(p.remain));
    put($('eta'),clock(p.time));put($('countdown'),duration(p.left));
    const local=sim.trains[0];let points='Main line · departure order';
    if(sim.plan==='loop'){
      if(local.depB!==null)points='Loop released · local cleared to rejoin';
      else if(local.arrB!==null)points='Local in loop · main line open';
      else if(local.k>=ENTRY)points='Local entering Maru loop';
      else points='Maru loop reserved for Local';
    }
    put($('points'),points);
    const atStation=mode==='station'&&!lost,network=mode==='map'||lost;
    put($('place'),network?'NETWORK / 42 KM':atStation?'STATION / KM '+stations[whichStation].km/1000:chosen.tag+' / KM '+(t.k/1000).toFixed(2));
    put($('subject'),network?'Balotra corridor':atStation?stations[whichStation].name:chosen.name);
    maps.forEach(fn=>fn(sim));
    let net=0;
    rows.forEach((r,i)=>{
      const state=sim.trains[i],e=prediction(i),live=session.eta[i],other=session.otherEta[i],saving=session.saving(i);
      r.row.classList.toggle('selected-row',i===selected);put(r.status,stateNames[state.state]);put(r.speed,(state.v*3.6).toFixed(1)+' km/h');
      put(r.next,state.arrC===null?stations[e.next].code+' · '+km(e.remain):'Arrived');put(r.count,duration(e.left));
      put(r.b,clock(state.arrB??live.b)+(state.arrB===null?'':' ✓'));put(r.c,clock(state.arrC??live.c)+(state.arrC===null?'':' ✓'));
      put(r.main,clock(sim.plan==='main'?live.c:other.c));put(r.loop,clock(sim.plan==='loop'?live.c:other.c));
      put(r.delta,saving?duration(Math.abs(saving))+(saving>0?' earlier':' later'):'Same time');r.delta.className=saving<0?'later':'earlier';net+=saving;
    });
    put($('netTitle'),net<0?'Combined additional train time':'Combined arrival time saved');
    const total=Math.abs(net),combined=Math.floor(total/60)+' min '+pad(total%60)+' s';
    put($('netSaving'),combined);$('netSaving').className=net<0?'later':'earlier';
    put($('gainLabel'),(sim.complete&&session.other.complete?'Total':'Projected')+(net<0?' loop penalty':' loop saving'));
    put($('gainValue'),combined+' ↗');
    if(tab==='log'&&logSize!==sim.events.length){
      const list=$('eventList');list.replaceChildren();
      if(!sim.events.length){const li=document.createElement('li');li.textContent='Timetable ready · first departure at 08:00:00';list.append(li);}
      for(const e of [...sim.events].reverse()){
        const li=document.createElement('li'),ts=document.createElement('time');ts.textContent=clock(e.time);
        li.append(ts,document.createTextNode((services[e.i]?.name||'Dispatch')+' · '+e.text));list.append(li);
      }logSize=sim.events.length;
    }
  }
  function toggle(){if(session.live.complete)reset();playing=!playing;last=0;if(view)view.dirty=true;renderUI();}
  function watch(){
    const i=pendingPass();if(i<1)return;
    const until=Math.max(session.live.time,session.eta[i].pass-4);
    while(session.live.time<until)session.tick();
    fraction=0;playing=true;rate=1;$('rate').value='1';last=0;
    whichStation=1;$('station').value='1';chooseTrain(0,false);
    setMode(view&&!lost?(Math.abs(session.live.trains[0].k-MID)<70?'station':'exterior'):'map');
    renderUI();
  }
  function watchEntry(){
    if(session.live.plan!=='loop'||session.live.trains[0].loopEntry!==null)return;
    const at=session.eta[0].loopEntry-3;
    while(session.live.time<at)session.tick();
    fraction=0;playing=true;rate=10;last=0;$('rate').value='10';chooseTrain(0,false);
    setMode(view&&!lost?'exterior':'map');
    if(view){view.angle=-1.98;view.height=.58;view.zoom=1.34;view.dirty=true;}
    renderUI();
  }
  function frame(now){
    const dt=last?Math.min((now-last)/1000,.5):0;last=now;
    if(playing){
      fraction+=dt*rate;
      while(fraction>=1&&!session.live.complete){session.tick();fraction--;}
      if(session.live.complete){playing=false;fraction=0;if(view)view.dirty=true;renderUI();}
    }
    if(view&&!lost&&mode!=='map')view.draw(session.live,fraction,playing,dt);
    if(now>=nextUI){renderUI();nextUI=now+100;}
    frameId=requestAnimationFrame(frame);
  }
  $('play').onclick=toggle;$('reset').onclick=reset;$('policy').onchange=reset;$('watch').onclick=watch;$('entry').onclick=watchEntry;
  $('train').onchange=e=>chooseTrain(Number(e.target.value),true);
  $('speed').oninput=e=>{session.speed(selected,Number(e.target.value));renderUI();};
  $('speed').onchange=()=>{session.live.event(selected,'Target changed to '+session.live.speeds[selected]+' km/h');renderUI();};
  $('restriction').onchange=e=>{session.restrict(e.target.checked);session.live.event(-1,e.target.checked?'55 km/h restriction applied':'Section speed restored');renderUI();};
  $('rate').onchange=e=>{rate=Number(e.target.value);last=0;};
  $('station').onchange=e=>{whichStation=Number(e.target.value);setMode('station');};
  document.querySelectorAll('[data-view]').forEach(el=>el.onclick=()=>setMode(el.dataset.view));
  document.querySelectorAll('[data-train-label]').forEach(el=>el.onclick=()=>chooseTrain(Number(el.dataset.trainLabel),true));
  document.querySelectorAll('[data-panel]').forEach(el=>el.onclick=()=>{
    tab=el.dataset.panel;
    for(const id of ['arrivals','comparison','log'])$(id).hidden=tab!==id;
    document.querySelectorAll('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));renderUI();
  });
  $('showGain').onclick=()=>{
    document.querySelector('[data-panel="comparison"]').click();$('comparison').scrollIntoView({block:'nearest'});
  };
  $('zoomOut').onclick=()=>view?.zoomBy(1.16);$('zoomIn').onclick=()=>view?.zoomBy(1/1.16);
  $('full').onclick=async()=>{
    const el=$('viewport');if(document.fullscreenElement){await document.exitFullscreen();return;}
    if(el.classList.contains('expanded')){el.classList.remove('expanded');return;}
    try{await el.requestFullscreen();}catch{el.classList.add('expanded');}
  };
  $('guide').onclick=()=>$('guideDialog').showModal();$('close').onclick=()=>$('guideDialog').close();
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')$('viewport').classList.remove('expanded');
    if(e.code==='Space'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!$('guideDialog').open&&!e.target.closest('button,a,input,select,summary,[role="button"]')){
      e.preventDefault();toggle();
    }
  });
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(frameId);last=0;if(document.hidden){playing=false;if(view)view.dirty=true;renderUI();}
    else frameId=requestAnimationFrame(frame);
  });
  let previousView='exterior';
  $('world').addEventListener('webglcontextlost',e=>{e.preventDefault();previousView=mode;lost=true;playing=false;setMode('map');});
  $('world').addEventListener('webglcontextrestored',()=>{lost=false;setMode(previousView);});
  new ResizeObserver(()=>view?.resize()).observe($('scene'));
  reset();
  requestAnimationFrame(()=>{
    try {view=new CorridorView($('world'));setMode('exterior');view.draw(session.live,0,false,0);}
    catch(e){console.warn('Corridor 3D unavailable',e);lost=true;setMode('map');}
    $('loading').hidden=true;frameId=requestAnimationFrame(frame);
  });
})();
