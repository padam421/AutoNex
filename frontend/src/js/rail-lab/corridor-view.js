(function () {
  'use strict';
  const T=THREE,{stations,mainRoutes}=RailCorridor;
  class CorridorView {
    constructor(canvas){
      this.canvas=canvas;this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
      this.renderer.outputColorSpace=T.SRGBColorSpace;
      const gl=this.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
      this.software=ext && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
      this.scene=new T.Scene();this.scene.fog=new T.FogExp2('#e3cfac',.00135);
      const sky=RailLighting.sky(this.scene);sky.horizon.value.set('#f0d5ad');sky.top.value.set('#719db5');
      this.scene.environment=RailLighting.environment();
      this.scene.add(new T.HemisphereLight('#eef4ff','#b39b78',1.42));
      const sun=new T.DirectionalLight('#ffdfad',2.02);sun.position.set(38,64,27);this.scene.add(sun);
      this.camera=new T.PerspectiveCamera(40,1,.24,2100);
      this.world=CorridorWorld.build(this.scene);
      this.fleet=[0,1,2].map(i=>CorridorStock.build(i,this.scene));
      const shadow=RailModel.canvasTexture(96,48,(c,w,h)=>{
        c.scale(w/2,h/2);const g=c.createRadialGradient(1,1,.1,1,1,1);
        g.addColorStop(0,'rgba(42,34,24,.9)');g.addColorStop(.68,'rgba(42,34,24,.58)');g.addColorStop(1,'rgba(42,34,24,0)');
        c.fillStyle=g;c.fillRect(0,0,2,2);
      });
      const mat=new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false});
      const shadowShape=new T.PlaneGeometry(20.4,4.8);
      for(const stock of this.fleet)for(const car of stock.cars){
        const contact=new T.Mesh(shadowShape,mat);contact.rotation.x=-Math.PI/2;contact.position.y=.214;
        if(car.g===stock.engine?.body||car.g===stock.tender?.body){contact.scale.x=.67;contact.position.y=.58;}
        car.g.add(contact);
      }
      // Flat-lit vertex colours keep the moving scene affordable on software WebGL.
      this.materials=[];const variants=new Map();
      this.scene.traverse(obj=>{
        const m=obj.material;if(!m?.isMeshStandardMaterial)return;
        if(!variants.has(m))variants.set(m,new T.MeshLambertMaterial({color:m.color,map:m.map,vertexColors:m.vertexColors,side:m.side}));
        this.materials.push([obj,m,variants.get(m)]);
      });
      this.mode='exterior';this.station=0;this.train=0;this.slim=false;this.slowFrames=0;this.dirty=true;
      this.eye=new T.Vector3();this.look=new T.Vector3();
      this.projected=new T.Vector3();this.labels=Array.from(document.querySelectorAll('[data-train-label]'));
      this.resetAngle();this.resize();this.controls();
    }
    resetAngle(){this.angle=.82;this.height=.205;this.zoom=1;this.dirty=true;}
    resize(){
      const w=this.canvas.clientWidth,h=this.canvas.clientHeight;if(!w||!h)return;
      this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,this.slim?.67:1.35));
      this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.dirty=true;
    }
    controls(){
      const el=this.canvas,pts=new Map(),span=()=>{const [a,b]=[...pts.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0;};
      el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});});
      el.addEventListener('pointermove',e=>{
        const p=pts.get(e.pointerId);if(!p)return;
        const before=span(),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
        if(before&&span()>1)this.zoomBy(before/span());
        else {this.angle-=dx*.007;this.height=T.MathUtils.clamp(this.height+dy*.005,.06,1.32);}
        this.dirty=true;
      });
      for(const evt of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(evt,e=>pts.delete(e.pointerId));
      el.addEventListener('wheel',e=>{e.preventDefault();this.zoomBy(Math.exp(Math.sign(e.deltaY)*.11));},{passive:false});
    }
    zoomBy(f){this.zoom=T.MathUtils.clamp(this.zoom*f,.55,3);this.dirty=true;}
    setMode(mode){this.mode=mode;this.resetAngle();}
    placeLabels(){
      const w=this.canvas.clientWidth,h=this.canvas.clientHeight,placed=[];
      this.labels.forEach((label,i)=>{
        const vehicle=this.fleet[i].cars[0].g,point=this.projected.copy(vehicle.position);
        point.y+=this.train===i?6.8:6.1;
        const distance=point.distanceTo(this.camera.position);point.project(this.camera);
        label.hidden=distance>330||point.z>1||point.z<0||Math.abs(point.x)>.98||Math.abs(point.y)>.90||(this.mode==='driver'&&i===this.train);
        if(label.hidden)return;
        const width=label.offsetWidth,x=T.MathUtils.clamp((point.x*.5+.5)*w-width/2,3,w-width-3);
        let y=T.MathUtils.clamp((.5-point.y*.5)*h-17,40,h-65);
        while(placed.some(box=>x<box.x+box.w+4&&x+width>box.x-4&&Math.abs(y-box.y)<22))y-=22;
        placed.push({x,y,w:width});label.style.transform='translate('+Math.round(x)+'px,'+Math.round(Math.max(3,y))+'px)';
      });
    }
    draw(sim,fraction,moving,frameTime){
      if(!moving&&!this.dirty)return;
      if(moving)this.slowFrames=frameTime>.05?Math.min(45,this.slowFrames+1):Math.max(0,this.slowFrames-1);
      const cheap=!!(moving&&(this.software||this.slowFrames>24||this.slim&&this.slowFrames>4));
      if(cheap!==this.slim){
        this.slim=cheap;for(const [obj,original,lite] of this.materials)obj.material=cheap?lite:original;
        this.resize();
      }
      // Sample one future tick for smooth motion between the two genuine model states.
      const signature=[sim.time,sim.restriction,...sim.speeds].join('/');
      if(this.source!==sim||this.signature!==signature){
        this.source=sim;this.signature=signature;this.next=sim.copy();this.next.tick();
      }
      for(let i=0;i<3;i++){
        const train=sim.trains[i],stock=this.fleet[i],route=sim.routes[i];
        const s=train.s+(this.next.trains[i].s-train.s)*fraction;
        for(const car of stock.cars){
          const sample=d=>route.at(route.chainage(s-car.offset+d));
          const a=sample(-3),b=sample(3);
          const heritage=car.g===stock.engine?.body||car.g===stock.tender?.body;
          car.g.position.set((a.x+b.x)/2,heritage?-.16:0,(a.z+b.z)/2);car.g.rotation.y=Math.atan2(a.z-b.z,b.x-a.x);
        }
        if(stock.engine){
          for(const part of [stock.engine,stock.tender]){
            for(const wheel of part.wheels)wheel.g.rotation.z=-s/(wheel.r*.66);
            const phase=s/(1.22*.66);
            for(const rod of part.rods){rod.position.x=-Math.sin(phase)*.67;rod.position.y=1.74-Math.cos(phase)*.67;}
          }
        }
      }
      const first=this.fleet[this.train].cars[0].g, yaw=first.rotation.y;
      const isStation=this.mode==='station',anchor=isStation?mainRoutes[1].at(stations[this.station].km):first.position;
      const k=isStation?stations[this.station].km:sim.trains[this.train].k;
      this.world.sleepers(k);this.world.signal(sim);
      const fit=Math.max(1,1.5/this.camera.aspect),angle=this.angle+(isStation?0:yaw);
      const dist=(isStation?65:36)*this.zoom*fit,h=this.height+(isStation?.095:0);
      this.look.set(anchor.x-(isStation?13:4.8)*Math.cos(isStation?0:yaw),2.5,anchor.z+(isStation?3.9:4.8*Math.sin(yaw)));
      this.eye.set(this.look.x+Math.sin(angle)*Math.cos(h)*dist,this.look.y+dist*Math.sin(h),this.look.z+Math.cos(angle)*Math.cos(h)*dist);
      this.camera.fov=39;
      if(this.mode==='driver'){
        const d=this.train===0?-2.6:7.55;
        this.eye.set(anchor.x+d*Math.cos(yaw)+.88*Math.sin(yaw),this.train===0?4.3:3.72,anchor.z-d*Math.sin(yaw)+.88*Math.cos(yaw));
        this.look.set(this.eye.x+100*Math.cos(yaw),3.1,this.eye.z-100*Math.sin(yaw));this.camera.fov=50*this.zoom;
      }
      this.camera.fov=Math.min(90,this.camera.fov);this.camera.position.copy(this.eye);this.camera.lookAt(this.look);this.camera.updateProjectionMatrix();
      this.renderer.render(this.scene,this.camera);this.placeLabels();this.dirty=false;
    }
  }
  window.CorridorView=CorridorView;
})();
