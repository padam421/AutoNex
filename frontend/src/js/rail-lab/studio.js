(function () {
  'use strict';
  const $=id=>document.getElementById(id), {Run,STEP,track,LENGTH}=KavachSim;
  const icons={
    play:'<path d="m6 3 13 9-13 9z"/>',pause:'<path d="M6 4h4v16H6zm8 0h4v16h-4z"/>',
    stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>',reset:'<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
    orbit:'<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-26 12 12)"/><circle cx="12" cy="12" r="2"/>',
    cab:'<path d="M3 18v-6l2-7h14l2 7v6M4 13h16M12 5v8m-8 5h16"/><path d="M7 16h2m6 0h2"/>',
    map:'<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zm6-3v15m8-12v15"/>',
    chip:'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4M18 9h4m-4 6h4"/>',
    expand:'<path d="M3 9V3h6m6 0h6v6M9 21H3v-6m18 0v6h-6"/>',
    settings:'<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
    sliders:'<path d="M6 3v6m0 4v8m6-18v11m0 4v3m6-18v3m0 4v11M3 10h6m0 6h6m0-8h6"/>',
    book:'<path d="M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zm9 1v15"/>',
    pulse:'<path d="M2 13h5l3-8 4 14 3-9 2 3h3"/>',log:'<path d="M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1"/>',
    chevron:'<path d="m6 9 6 6 6-6"/>',external:'<path d="M7 17 18 6M7 6h11v11"/>'
  };
  function icon(el,name){el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';}
  document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
  const descriptions={
    free:'Drive the oval and change the target speed while the train is moving.',
    obstacle:'A block sits 62 cm ahead of the nose. Watch the drive slow, brake and latch.',
    radio:'The onboard radio disconnects at 4 s. Watch the heartbeat timeout stop the drive.'
  };
  const names={orbit:'Exterior camera',cab:'Driver camera',overview:'Route overview',bench:'Sensor bench camera',sensorCam:'Fixed ESP32-CAM · simulated'};
  const status={ready:'Ready',running:'Running',manual:'Braked',lost:'Link stop',obstacle:'Block stop'};
  const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+(Math.floor(t%60)).toString().padStart(2,'0')+'.'+Math.floor(t*10)%10;
  const set=(id,value)=>{const el=$(id),s=String(value);if(el.textContent!==s)el.textContent=s;};
  const fill=el=>el.style.setProperty('--fill',((el.value-el.min)/(el.max-el.min)*100)+'%');
  let run,view,mode='orbit',panel='telemetry',lastEvent=null,lastAction='',lastFrame=0,accumulator=0,nextUI=0,raf=0;
  let trace=[],nextSample=0,fallback=false;
  const preferenceKey='kavach.rail-lab.settings.v1';
  function saveSettings(){
    const prefs={};for(const id of ['scenario','speed','layout','weather','quality'])prefs[id]=$(id).value;
    prefs.cutaway=$('cutaway').checked;
    try{localStorage.setItem(preferenceKey,JSON.stringify(prefs));}catch{/* Private browsing can disable storage. */}
  }
  function restoreSettings(){
    try{
      const p=JSON.parse(localStorage.getItem(preferenceKey));if(!p)return;
      for(const id of ['scenario','layout','weather','quality']){
        if(Array.from($(id).options).some(o=>o.value===p[id]))$(id).value=p[id];
      }
      const speed=Number(p.speed);if(Number.isInteger(speed)&&speed>=3&&speed<=24)$('speed').value=speed;
      $('cutaway').checked=p.cutaway===true;
    }catch{/* A fresh session uses the defaults. */}
  }
  function reset(){
    run=new Run($('scenario').value,Number($('speed').value));
    $('benchDistance').value=40;$('echo').checked=true;$('ir').checked=false;$('tilt').value=0;
    $('faults').open=false;trace=[];nextSample=0;lastEvent=null;accumulator=0;
    set('scenarioHint',descriptions[run.scenario]);view?.refreshShadow();refresh();
  }
  function markScene(){if(view){view.dirty=true;view.refreshShadow();}refresh();}
  function play(){
    if(run.paused){run.paused=false;run.log('Simulation resumed');}
    else if(!run.armed)run.arm();
    else{run.paused=true;run.log('Simulation paused');}
    accumulator=0;refresh();
  }
  function stop(){if(run.armed){run.paused=false;run.stop();refresh();}}
  function selectCamera(name){
    mode=name;view?.setCamera(name);set('viewTag',fallback?'2D route view':names[name]);
    document.querySelectorAll('[data-camera]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.camera===name));
    locationLabel();
  }
  function locationLabel(){
    const table=$('layout').value==='board', cut=$('cutaway').checked&&mode==='orbit';
    set('locCode',cut?'4 × AA / PROPOSED ONBOARD DRIVE':mode==='bench'||mode==='sensorCam'?'ESP32 / TRACKSIDE':table?'MODEL RAILWAY / 240 CM':'BLT / RAJASTHAN');
    set('locName',cut?'Battery tender':mode==='bench'?'Trackside sensor bench':mode==='sensorCam'?'Trackside camera':table?'Engineering tabletop':'Balotra test loop');
  }
  function selectPanel(name){
    panel=name;
    for(const id of ['telemetry','sensors','events']) $(id).hidden=id!==name;
    document.querySelectorAll('[data-panel]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.panel===name));
    if(name==='sensors'&&!fallback)selectCamera('bench');
    if(name==='events')lastEvent=null;
    refresh();
  }
  function mapMarker(el,s){
    const p=track(s);el.setAttribute('cx',(64+p.x*.933).toFixed(2));el.setAttribute('cy',(34+p.z*.9524).toFixed(2));
  }
  function plot(){
    const can=$('trace'),ctx=can.getContext('2d'),w=can.width,h=can.height;
    ctx.clearRect(0,0,w,h);ctx.strokeStyle='#465149';ctx.beginPath();ctx.moveTo(0,h-2);ctx.lineTo(w,h-2);ctx.stroke();
    ctx.strokeStyle='#e8a562';ctx.lineWidth=1.8;ctx.beginPath();let pen=false;
    trace.forEach((v,i)=>{if(v===null){pen=false;return;}const x=w-(trace.length-i-1)*w/59,y=h-2-v*(h-4)/24;
      if(pen)ctx.lineTo(x,y);else ctx.moveTo(x,y);pen=true;});ctx.stroke();
  }
  function refresh(){
    const reason=run.paused?'Paused':run.slow?'Slowing':status[run.reason];
    set('state',reason);$('state').dataset.tone=run.paused||run.slow?'warn':!run.armed&&run.started?'stop':'';
    const action=run.paused?'Resume run':!run.started?'Start run':run.armed?'Pause run':'Re-arm drive';
    if(action!==lastAction){$('play').querySelector('span').textContent=action;icon($('play').querySelector('i'),action==='Pause run'?'pause':'play');lastAction=action;}
    $('play').disabled=!run.armed&&!run.paused&&!run.canArm;$('stop').disabled=!run.armed;
    set('target',run.target);$('speed').disabled=!run.link;fill($('speed'));set('clock',clock(run.time));mapMarker($('mapDot'),run.position);
    $('mapBlock').setAttribute('visibility',run.obstacle===null?'hidden':'visible');if(run.obstacle!==null)mapMarker($('mapBlock'),run.obstacle);
    set('block',run.obstacle===null?'Place obstacle':'Remove obstacle');set('radio',run.link?'Disconnect radio':'Restore radio');
    const hint=!run.link?'Restore the radio in Test inputs.':(!run.armed&&run.gap<=17)?'Remove the obstacle in Test inputs to re-arm.':
      run.paused?'Simulation time is paused.':!run.armed&&run.started?(run.speed>.01?'Braking to a standstill.':'Drive stopped. Re-arm to move again.'):'';
    set('actionHint',hint);
    if(panel==='telemetry'){
      set('actual',run.link?run.measured.toFixed(1):'—');
      const sees=run.link&&run.gap<=50;set('front',sees?run.gap.toFixed(1):'—');set('frontUnit',sees?'cm':'');
      set('rangeNote',!run.link?'Telemetry unavailable':sees?(run.gap<=17?'Stop threshold':run.gap<=36?'Speed limit active':'Block detected'):'No block in range');
      set('distance',(run.travel/100).toFixed(2));set('lap','Lap '+String(1+Math.floor(run.travel/LENGTH)).padStart(2,'0')+' · 2.40 m loop');
      set('link',run.link?'Connected':'Lost');$('link').style.color=run.link?'':'#f5ac9c';
      set('pulses',run.link?run.pulses+' encoder pulses':'Onboard telemetry stale');plot();
    }
    if(panel==='sensors'){
      set('benchValue',run.echo?run.benchCm+' cm':'Unknown');fill($('benchDistance'));
      set('led','LED '+(run.led?'on':'off'));set('relay','Relay / buzzer '+(run.relay?'on':'off'));
      $('led').classList.toggle('lit',run.led);$('relay').classList.toggle('lit',run.relay);
      $('tap').disabled=run.paused||run.relay||run.quiet>0;$('benchDistance').disabled=!run.echo;
      set('tiltValue',run.tilt+'°');fill($('tilt'));
      const angle=run.tilt*Math.PI/180;set('axes','Ax '+Math.sin(angle).toFixed(2)+' g · Az '+Math.cos(angle).toFixed(2)+' g');
      set('camFeed',mode==='sensorCam'?'Return to bench view':'View fixed ESP32-CAM');
    }
    set('eventCount',run.events.length);
    if(lastEvent!==run.events[0]&&panel==='events'){
      const frag=document.createDocumentFragment();
      for(const event of run.events){
        const li=document.createElement('li'),t=document.createElement('time');
        t.textContent=clock(event.time);li.append(t,document.createTextNode(event.message));frag.append(li);
      }
      $('eventList').replaceChildren(frag);lastEvent=run.events[0];
    }
  }
  // The route monitor remains operable on machines without a usable WebGL context.
  function drawPlan(){
    const canvas=$('plan'),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const c=canvas.getContext('2d'),scale=Math.min(w/118,h/66),X=x=>w/2+x*scale,Y=z=>h*.48+z*scale;
    c.fillStyle='#28332e';c.fillRect(0,0,w,h);c.strokeStyle='#38453e';c.lineWidth=1;
    for(let x=0;x<w;x+=22){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
    for(let y=0;y<h;y+=22){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
    c.beginPath();for(let s=0;s<=LENGTH;s++){const p=track(s);if(s)c.lineTo(X(p.x),Y(p.z));else c.moveTo(X(p.x),Y(p.z));}
    c.strokeStyle='#c4b7a0';c.lineWidth=4;c.stroke();c.strokeStyle='#393e38';c.lineWidth=2;c.stroke();
    function marker(s,wid,depth,col){const p=track(s);c.save();c.translate(X(p.x),Y(p.z));c.rotate(-p.yaw);c.fillStyle=col;c.fillRect(-wid*scale/2,-depth*scale/2,wid*scale,depth*scale);c.restore();}
    marker(run.position-11.2,7.4,3.7,'#b8ab91');marker(run.position,15,4,'#eca363');
    if(run.obstacle!==null)marker(run.obstacle,.8,4,'#f07859');
    c.textAlign='center';c.fillStyle='#d9ddcf';c.font='13px Segoe UI';c.fillText('2D route monitor · 3D unavailable',w/2,Y(0));
  }
  function degrade(){
    fallback=true;$('world').hidden=true;$('plan').hidden=false;
    document.querySelectorAll('[data-camera],#zoomIn,#zoomOut,#layout,#quality,#weather,#camFeed,#cutaway').forEach(el=>el.disabled=true);
    set('viewTag','2D route view');$('loading').hidden=true;drawPlan();
  }
  function frame(now){
    const dt=lastFrame?Math.max(0,(now-lastFrame)/1000):0;lastFrame=now;
    // Limit catch-up after an OS stall. Hidden tabs suspend the session explicitly.
    accumulator+=Math.min(dt,.20);
    const lamp=run.led,reason=run.reason,link=run.link;
    while(accumulator>=STEP){
      run.step();accumulator-=STEP;
      if(run.time>=nextSample){trace.push(run.link?run.measured:null);if(trace.length>60)trace.shift();nextSample=run.time+.20;}
    }
    if(view && (lamp!==run.led||reason!==run.reason||link!==run.link))view.dirty=true;
    if((run.reason==='lost'||run.reason==='obstacle')&&reason!==run.reason)$('faults').open=true;
    if(!fallback&&view){if(run.speed>0)view.adapt(dt*1000);view.draw(run,now);}
    if(now>=nextUI){refresh();if(fallback)drawPlan();nextUI=now+100;}
    raf=requestAnimationFrame(frame);
  }
  function launch(){
    try{
      view=new RailView($('world'));view.setLayout($('layout').value);view.setWeather($('weather').value);view.setQuality($('quality').value);
      view.tender.shell.visible=!$('cutaway').checked;locationLabel();view.draw(run,performance.now(),true);$('loading').hidden=true;
    }
    catch(error){console.warn('3D railway unavailable',error);degrade();}
    raf=requestAnimationFrame(frame);
  }
  $('scenario').onchange=()=>{saveSettings();reset();};$('reset').onclick=reset;$('play').onclick=play;$('stop').onclick=stop;
  $('speed').oninput=e=>{run.target=Number(e.target.value);refresh();};
  $('speed').onchange=()=>{saveSettings();run.log('Target speed · '+run.target+' cm/s');refresh();};
  $('block').onclick=()=>{if(run.obstacle===null)run.placeObstacle();else run.clearObstacle();markScene();};
  $('radio').onclick=()=>{run.setLink(!run.link);refresh();};
  $('benchDistance').oninput=e=>{run.benchCm=Number(e.target.value);markScene();};
  $('echo').onchange=e=>{run.echo=e.target.checked;markScene();};
  $('ir').onchange=e=>{run.ir=e.target.checked;markScene();};
  $('tap').onclick=()=>{run.tap();markScene();};
  $('tilt').oninput=e=>{run.tilt=Number(e.target.value);markScene();};
  $('camFeed').onclick=()=>{selectCamera(mode==='sensorCam'?'bench':'sensorCam');refresh();};
  document.querySelectorAll('[data-camera]').forEach(el=>el.onclick=()=>selectCamera(el.dataset.camera));
  document.querySelectorAll('[data-panel]').forEach(el=>el.onclick=()=>selectPanel(el.dataset.panel));
  $('layout').onchange=e=>{view?.setLayout(e.target.value);locationLabel();saveSettings();};
  $('weather').onchange=e=>{view?.setWeather(e.target.value);saveSettings();};
  $('quality').onchange=e=>{view?.setQuality(e.target.value);saveSettings();};
  $('cutaway').onchange=()=>{if(view){view.tender.shell.visible=!$('cutaway').checked;view.refreshShadow();selectCamera('orbit');}saveSettings();};
  $('zoomOut').onclick=()=>view?.adjustZoom(1.15);$('zoomIn').onclick=()=>view?.adjustZoom(1/1.15);
  async function fullscreen(){
    const el=$('viewport');
    if(document.fullscreenElement){await document.exitFullscreen();return;}
    if(el.classList.contains('expanded')){el.classList.remove('expanded');return;}
    try{await el.requestFullscreen();}catch{el.classList.add('expanded');}
  }
  $('full').onclick=fullscreen;
  $('settings').onclick=()=>$('sceneDialog').showModal();$('guide').onclick=()=>$('guideDialog').showModal();
  document.querySelectorAll('[data-close]').forEach(el=>el.onclick=()=>el.closest('dialog').close());
  document.querySelectorAll('dialog').forEach(el=>el.addEventListener('click',e=>{if(e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close();}}));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')$('viewport').classList.remove('expanded');
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.target.matches('input,select,textarea'))return;
    if(e.code==='Space'&&!e.target.closest('button,a,summary')){e.preventDefault();play();}
    if(e.key.toLowerCase()==='b')stop();
    if(!fallback&&['1','2','3','4'].includes(e.key))selectCamera(Object.keys(names)[Number(e.key)-1]);
  });
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(raf);lastFrame=0;accumulator=0;
    if(document.hidden){if(run.started&&!run.paused){run.paused=true;run.log('Paused while tab hidden');refresh();}}
    else raf=requestAnimationFrame(frame);
  });
  $('world').addEventListener('webglcontextlost',e=>{e.preventDefault();if(run.started)run.paused=true;run.log('Graphics interrupted · route monitor active');degrade();refresh();});
  $('world').addEventListener('webglcontextrestored',()=>{
    if(!view)return;
    fallback=false;$('world').hidden=false;$('plan').hidden=true;
    document.querySelectorAll('[data-camera],#zoomIn,#zoomOut,#layout,#quality,#weather,#camFeed,#cutaway').forEach(el=>el.disabled=false);
    set('viewTag',names[mode]);view.resize();view.refreshShadow();run.log('3D renderer restored');refresh();
  });
  new ResizeObserver(()=>{view?.resize();if(fallback)drawPlan();}).observe($('scene'));
  restoreSettings();reset();requestAnimationFrame(launch);
})();
