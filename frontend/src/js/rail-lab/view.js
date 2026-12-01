(function () {
  'use strict';
  const T=THREE, {track}=KavachSim;
  const climates={
    afternoon: {top:'#6a9eb8',horizon:'#edcaa2',sun:'#ffe0b8',sky:'#e9f0fb',soil:'#8b8276',fog:.0048,power:2.10},
    noon: {top:'#568fb8',horizon:'#d6e5dc',sun:'#fff1d3',sky:'#e4eeff',soil:'#928c73',fog:.0032,power:2.6},
    mist: {top:'#99a8aa',horizon:'#d5d4c4',sun:'#f0e8d7',sky:'#e7ece7',soil:'#a29c88',fog:.010,power:1.15}
  };
  function sky(scene) {
    const m=new T.ShaderMaterial({
      uniforms:{top:{value:new T.Color()},horizon:{value:new T.Color()},sun:{value:new T.Vector3(-.42,.28,-.82).normalize()}},
      vertexShader:'varying vec3 dir; void main(){dir=position;vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=clip.xyww;}',
      fragmentShader:`varying vec3 dir;uniform vec3 top;uniform vec3 horizon;uniform vec3 sun;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
        void main(){vec3 d=normalize(dir); float h=max(0.,d.y);vec3 c=mix(horizon,top,pow(min(h*1.35,1.),.48));
          vec2 p=d.xz/(h+.17)*2.7;float n=noise(p)*.56+noise(p*2.07)*.27+noise(p*4.14)*.12+noise(p*8.2)*.05;
          c=mix(c,vec3(.97,.92,.83),smoothstep(.50,.73,n)*.54*smoothstep(.005,.12,h));
          float s=max(0.,dot(d,sun));c+=vec3(.44,.28,.12)*pow(s,30.)+vec3(1.1,.85,.47)*smoothstep(.9991,.9997,s);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,side:T.BackSide,depthWrite:false
    });
    const dome=new T.Mesh(new T.SphereGeometry(325,28,16),m);dome.renderOrder=1000;dome.frustumCulled=false;scene.add(dome);
    return m.uniforms;
  }
  function environment() {
    const map=RailModel.canvasTexture(256,128,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);
      for(const [n,color] of [[0,'#849eaf'],[.38,'#e2e5d9'],[.50,'#fff2c8'],[.54,'#80765e'],[1,'#675746']])g.addColorStop(n,color);
      c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff7d7';c.fillRect(137,28,36,23);
    });
    map.mapping=T.EquirectangularReflectionMapping;return map;
  }
  function pose(body,s,span) {
    const a=track(s+span),b=track(s-span);
    body.position.set((a.x+b.x)*.5,0,(a.z+b.z)*.5);
    body.rotation.y=Math.atan2(b.z-a.z,a.x-b.x);
  }
  class View {
    constructor(canvas) {
      this.canvas=canvas;this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
      this.renderer.outputColorSpace=T.SRGBColorSpace;
      this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;
      this.renderer.shadowMap.autoUpdate=false;
      this.scene=new T.Scene();this.scene.environment=environment();this.scene.fog=new T.FogExp2(0xe1cdb0,.005);
      this.camera=new T.PerspectiveCamera(40,1,.11,480);
      this.sky=sky(this.scene);
      this.hemi=new T.HemisphereLight(0xffffff,0xb6a386,1.2);this.scene.add(this.hemi);
      this.sun=new T.DirectionalLight(0xffdfb3,2.3);this.sun.position.set(44,62,38);this.sun.castShadow=true;
      Object.assign(this.sun.shadow.camera,{left:-66,right:66,top:55,bottom:-55,near:.5,far:180});
      this.sun.shadow.mapSize.set(2048,2048);this.sun.shadow.bias=-.00022;this.sun.shadow.normalBias=.025;
      this.scene.add(this.sun);
      this.world=RailLandscape(this.scene);this.engine=RailModel.locomotive();this.tender=RailModel.tender();
      this.scene.add(this.engine.body,this.tender.body);
      const shadowMap=RailModel.canvasTexture(128,64,(ctx,w,h)=>{
        ctx.scale(w/2,h/2);const g=ctx.createRadialGradient(1,1,.05,1,1,1);
        g.addColorStop(0,'rgba(22,18,11,.75)');g.addColorStop(.6,'rgba(22,18,11,.48)');g.addColorStop(1,'rgba(22,18,11,0)');
        ctx.fillStyle=g;ctx.fillRect(0,0,2,2);
      });
      for(const [vehicle,length] of [[this.engine,16],[this.tender,8.9]]){
        const sh=new T.Mesh(new T.PlaneGeometry(length,5.1),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}));
        sh.rotation.x=-Math.PI/2;sh.position.y=.60;vehicle.body.add(sh);
      }
      this.point=new T.Vector3();this.look=new T.Vector3();
      this.dirty=true;this.frames=0;this.lastTravel=-1;this.lastShadow=-10;
      this.lowFrames=0;this.quality='auto';this.autoScale=1.35;this.economy=false;
      const gl=this.renderer.getContext(), debug=gl.getExtension('WEBGL_debug_renderer_info');
      this.software=!!debug && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
      this.lodMaterials=[];const variants=new Map();
      this.scene.traverse(mesh=>{
        const original=mesh.material;if(!original?.isMeshStandardMaterial)return;
        if(!variants.has(original))variants.set(original,new T.MeshLambertMaterial({
          color:original.color,map:original.map,vertexColors:original.vertexColors,side:original.side
        }));
        this.lodMaterials.push([mesh,original,variants.get(original)]);
      });
      this.pointers=new Map();this.cameraMode='orbit';this.resetCamera();
      this.setWeather('afternoon');this.resize();this.bindControls();
    }
    resetCamera() {
      this.angle=.73;this.elevation=.235;this.zoom=1;this.dirty=true;
    }
    setCamera(mode) {this.cameraMode=mode;this.resetCamera();}
    setWeather(name) {
      this.weather=name;
      const c=climates[name];this.sky.top.value.set(c.top);this.sky.horizon.value.set(c.horizon);
      this.hemi.color.set(c.sky);this.hemi.groundColor.set(c.soil);this.sun.color.set(c.sun);
      this.sun.intensity=c.power;this.sun.position.set(name==='noon'?12:44,name==='noon'?85:62,38);
      this.scene.fog.color.set(c.horizon);this.scene.fog.density=c.fog;this.refreshShadow();
    }
    setLayout(layout) {
      this.world.table.visible=layout==='board';this.world.scenery.visible=layout!=='board';this.refreshShadow();
    }
    setQuality(value) {
      this.quality=value;this.updateDetail(this.moving);this.resize();this.refreshShadow();
    }
    updateDetail(moving) {
      this.moving=moving;
      const cheap=this.quality==='eco'||(this.quality==='auto'&&moving&&(this.software||this.autoScale<.90));
      if(cheap===this.economy)return;
      this.economy=cheap;this.sun.castShadow=!cheap;
      for(const [mesh,original,simple] of this.lodMaterials)mesh.material=cheap?simple:original;
      this.resize();this.refreshShadow();
    }
    refreshShadow() {this.renderer.shadowMap.needsUpdate=true;this.dirty=true;}
    resize() {
      const w=this.canvas.clientWidth,h=this.canvas.clientHeight;
      if(!w||!h)return;
      const cap=this.economy?(this.software?.52:.79):this.quality==='high'?1.8:this.autoScale;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,cap));
      this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.dirty=true;
    }
    adjustZoom(factor) {this.zoom=T.MathUtils.clamp(this.zoom*factor,.55,2.2);this.dirty=true;}
    bindControls() {
      const el=this.canvas,pts=this.pointers;
      const span=()=>{const [a,b]=[...pts.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
      el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});});
      el.addEventListener('pointermove',e=>{
        const p=pts.get(e.pointerId);if(!p)return;
        const oldSpan=span(),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
        if(pts.size===2 && oldSpan>1){const next=span();if(next>1)this.adjustZoom(oldSpan/next);}
        else if(this.cameraMode==='orbit'||this.cameraMode==='overview'){
          this.angle-=dx*.008;this.elevation=T.MathUtils.clamp(this.elevation+dy*.006,-.02,1.13);this.dirty=true;
        }
      });
      for(const type of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(type,e=>pts.delete(e.pointerId));
      el.addEventListener('wheel',e=>{e.preventDefault();this.adjustZoom(Math.exp(Math.sign(e.deltaY)*.10));},{passive:false});
    }
    draw(run,now,force=false) {
      const w=this.world;
      this.updateDetail(run.speed>.02&&!run.paused);
      const moved=this.lastTravel!==run.travel;
      if(!(force||moved||this.dirty)) return;
      pose(this.engine.body,run.position,3.4);pose(this.tender.body,run.position-11.2,2.48);
      for(const vehicle of [this.engine,this.tender]){
        for(const {g,r} of vehicle.wheels)g.rotation.z=-run.travel/r;
        const phase=run.travel/1.22;
        for(const rod of vehicle.rods){
          rod.position.x=-Math.sin(phase)*.67;rod.position.y=1.74-Math.cos(phase)*.67;
        }
      }
      w.block.visible=run.obstacle!==null;
      if(w.block.visible){const p=track(run.obstacle);w.block.position.set(p.x,0,p.z);w.block.rotation.y=p.yaw;}
      w.card.visible=run.echo;w.card.position.set(4.28+run.benchCm,0,-13);w.card.rotation.y=Math.PI/2;
      w.imu.rotation.z=run.tilt*Math.PI/180;w.irCard.visible=run.ir;
      w.lamp.material.color.set(run.led?'#ffb539':'#914e36');w.lamp.material.emissive.set(run.led?'#ff7c10':'#180c05');
      this.scene.fog.density=w.table.visible?.001:climates[this.weather].fog*(this.cameraMode==='overview'?.62:1);
      const p=this.engine.body.position,yaw=this.engine.body.rotation.y;
      const fixedCamera=this.cameraMode==='cab'||this.cameraMode==='sensorCam';
      this.camera.far=this.economy&&this.cameraMode!=='overview'?135:480;
      this.camera.fov=fixedCamera?Math.min(100,57*this.zoom):40;this.camera.updateProjectionMatrix();
      const fit=Math.max(1,1.58/this.camera.aspect);
      if(this.cameraMode==='orbit'){
        const cutaway=!this.tender.shell.visible,follow=cutaway?this.tender.body:this.engine.body;
        const a=this.angle+follow.rotation.y,d=(cutaway?14.6:24.8)*this.zoom*fit,e=Math.max(.06,this.elevation)+(cutaway?.18:0);
        this.look.copy(follow.position);
        if(!cutaway){this.look.x-=2.4*Math.cos(yaw);this.look.z+=2.4*Math.sin(yaw);}
        this.look.y=cutaway?2.82:3.24;
        this.point.set(this.look.x+Math.sin(a)*Math.cos(e)*d,this.look.y+Math.sin(e)*d,this.look.z+Math.cos(a)*Math.cos(e)*d);
      }else if(this.cameraMode==='overview'){
        const a=this.angle-.45,e=T.MathUtils.clamp(.80+this.elevation,.22,1.52);
        // Fit all four board corners under any aspect ratio and orbit angle.
        const tanV=Math.tan(20*Math.PI/180),tanH=tanV*this.camera.aspect;
        let fitDistance=1;
        for(const x of [-55,55])for(const z of [-32,32]){
          const horizontal=x*Math.sin(a)+z*Math.cos(a),depth=horizontal*Math.cos(e);
          fitDistance=Math.max(fitDistance,depth+Math.abs(x*Math.cos(a)-z*Math.sin(a))/tanH,
            depth+(Math.abs(horizontal*Math.sin(e))+3)/tanV);
        }
        const d=fitDistance*1.06*this.zoom;
        this.look.set(0,0,0);this.point.set(Math.sin(a)*Math.cos(e)*d,Math.sin(e)*d,Math.cos(a)*Math.cos(e)*d);
      }else if(this.cameraMode==='cab'){
        const c=Math.cos(yaw),s=Math.sin(yaw);
        this.point.set(p.x-2.67*c+1.12*s,6.35,p.z+2.67*s+1.12*c);
        this.look.set(this.point.x+33*c,4.7,this.point.z-33*s);
      }else if(this.cameraMode==='sensorCam'){
        this.point.set(-24.18,3.51,-13.58);this.look.set(-17.7,1.2,-24);
      }else{
        this.look.set(-19,1.5,-13.5);this.point.set(-19+10.7*this.zoom*fit,1.5+7.2*this.zoom*fit,-13.5-14*this.zoom*fit);
      }
      this.camera.position.copy(this.point);this.camera.lookAt(this.look);
      if(moved && now-this.lastShadow>110){this.renderer.shadowMap.needsUpdate=true;this.lastShadow=now;}
      this.renderer.render(this.scene,this.camera);
      this.lastTravel=run.travel;this.dirty=false;this.frames++;
    }
    adapt(frameMs) {
      if(this.quality!=='auto')return;
      this.lowFrames=frameMs>35?this.lowFrames+1:Math.max(0,this.lowFrames-1);
      if(this.lowFrames>24 && this.autoScale>.72){
        this.autoScale=Math.max(.72,this.autoScale-.22);this.lowFrames=0;
        this.updateDetail(this.moving);
        this.resize();
      }
    }
  }
  window.RailView=View;
  window.RailLighting={sky,environment};
})();
