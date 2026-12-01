/* Local model space: +X points towards the locomotive's pilot, +Y is up. */
(function () {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2;
  const steel = new T.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: .56 });
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: .68, metalness: .12 });
  const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: .98 });
  // Small-scale finish variation stays attached to every moving part.
  for (const material of [steel,paint,matte]) {
    material.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 vPart;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPart=position;');
      shader.fragmentShader = `varying vec3 vPart;
        float grainHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
        float grain(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(mix(grainHash(i),grainHash(i+vec3(1,0,0)),f.x),mix(grainHash(i+vec3(0,1,0)),grainHash(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(grainHash(i+vec3(0,0,1)),grainHash(i+vec3(1,0,1)),f.x),mix(grainHash(i+vec3(0,1,1)),grainHash(i+1.),f.x),f.y),f.z);}
        `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          float patina=grain(vPart*vec3(1.7,4.2,1.7))*.56+grain(vPart*15.)*.44;
          diffuseColor.rgb *= .76+.39*patina;`);
    };
  }
  const cube = new T.BoxGeometry(1, 1, 1);
  const sphere = new T.SphereGeometry(1, 18, 10);
  const stone = new T.IcosahedronGeometry(1, 0);
  const forms = new Map();
  const vector = new T.Vector3(), normal = new T.Vector3(), tint = new T.Color();
  const transform = new T.Object3D(), normalMatrix = new T.Matrix3();
  function cylinderForm(ratio, sides) {
    const key = ratio + '/' + sides;
    if (!forms.has(key)) forms.set(key, new T.CylinderGeometry(ratio, 1, 1, sides));
    return forms.get(key);
  }
  // Bake fixed details by material; thousands of fasteners and sleepers take a few draw calls.
  class Batch {
    constructor(parent,cellSize=0) { this.parent = parent; this.cellSize=cellSize; this.parts = new Map(); }
    shape(geometry, color, x, y, z, sx, sy, sz, rx=0, ry=0, rz=0, mat=paint, quaternion=null) {
      const key=this.cellSize?mat.uuid+'/'+Math.floor(x/this.cellSize)+'/'+Math.floor(z/this.cellSize):mat;
      let part = this.parts.get(key);
      if (!part) { part = { material:mat, p: [], n: [], c: [], i: [] }; this.parts.set(key, part); }
      transform.position.set(x,y,z); transform.scale.set(sx,sy,sz);
      if (quaternion) transform.quaternion.copy(quaternion);
      else transform.rotation.set(rx,ry,rz,'YXZ');
      transform.updateMatrix(); normalMatrix.getNormalMatrix(transform.matrix); tint.set(color);
      const pos = geometry.attributes.position, norm = geometry.attributes.normal;
      const start = part.p.length / 3;
      for (let i = 0; i < pos.count; i++) {
        vector.fromBufferAttribute(pos,i).applyMatrix4(transform.matrix);
        normal.fromBufferAttribute(norm,i).applyMatrix3(normalMatrix).normalize();
        part.p.push(vector.x,vector.y,vector.z); part.n.push(normal.x,normal.y,normal.z);
        part.c.push(tint.r,tint.g,tint.b);
      }
      if (geometry.index) for (const index of geometry.index.array) part.i.push(start+index);
      else for (let i = 0; i < pos.count; i++) part.i.push(start+i);
    }
    box(x,y,z,w,h,d,col,mat=paint,ry=0,rz=0,rx=0) {
      this.shape(cube,col,x,y,z,w,h,d,rx,ry,rz,mat);
    }
    cyl(x,y,z,top,bottom,height,col,mat=steel,axis='y',sides=28) {
      this.shape(cylinderForm(top/bottom,sides),col,x,y,z,bottom,height,bottom,
        axis==='z'?PI/2:0,0,axis==='x'?-PI/2:0,mat);
    }
    ball(x,y,z,a,b,c,color,mat=paint) { this.shape(Math.max(a,b,c)<.20?stone:sphere,color,x,y,z,a,b,c,0,0,0,mat); }
    rod(a,b,r,color,mat=steel,sides=8) {
      const dir = new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      const len = dir.length();
      if (!len) return;
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
      this.shape(cylinderForm(1,sides),color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
        r,len,r,0,0,0,mat,q);
    }
    finish(shadows=true) {
      for (const p of this.parts.values()) {
        const g = new T.BufferGeometry();
        for (const [name,data] of [['position',p.p],['normal',p.n],['color',p.c]])
          g.setAttribute(name,new T.Float32BufferAttribute(data,3));
        g.setIndex(p.i); g.computeBoundingSphere();
        const mesh = new T.Mesh(g,p.material);
        mesh.castShadow = shadows; mesh.receiveShadow = true; this.parent.add(mesh);
      }
      this.parts.clear();
    }
  }
  function random(seed) { return () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296); }
  function canvasTexture(width,height,draw) {
    const canvas = document.createElement('canvas'); canvas.width=width; canvas.height=height;
    draw(canvas.getContext('2d'),width,height);
    const map = new T.CanvasTexture(canvas); map.colorSpace=T.SRGBColorSpace; map.anisotropy=4;
    return map;
  }
  function label(parent,x,y,z,w,h,lines,bg,ink,yaw=0) {
    const map=canvasTexture(768,Math.max(96,Math.round(768*h/w)),(c,W,H)=>{
      c.fillStyle=bg; c.fillRect(0,0,W,H); c.strokeStyle=ink; c.lineWidth=Math.max(2,H*.025);
      c.strokeRect(W*.025,H*.07,W*.95,H*.86); c.fillStyle=ink;
      c.textAlign='center'; c.textBaseline='middle';
      lines.forEach((s,i)=>{
        c.font='bold '+Math.floor(H*(lines.length===1?.62:.34))+'px Georgia, Nirmala UI, serif';
        c.fillText(s,W/2,H*(i+.55)/lines.length,W*.88);
      });
    });
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.7}));
    mesh.position.set(x,y,z); mesh.rotation.y=yaw; parent.add(mesh); return mesh;
  }
  const black='#27312f', iron='#323e3e', lacquer='#732c24', red='#ac4431', brass='#c29a5e',
    silver='#acada1', dark='#181f20', rubber='#272522';
  function wheel(parent,x,z,r,driver,encoder=false) {
    const g=new T.Group(), b=new Batch(g), side=Math.sign(z);
    g.position.set(x,.52+r,z); parent.add(g);
    // An annular rim leaves the space between spokes genuinely open.
    const rim=new T.TorusGeometry(r*.88,r*.116,7,32);
    b.shape(rim,'#a5a398',0,0,0,1,1,1,0,0,0,steel);
    for(let i=0;i<(driver?10:8);i++){
      const a=i*TAU/(driver?10:8);
      b.rod([0,0,0],[Math.sin(a)*r*.85,Math.cos(a)*r*.85,0],r*.07,driver?lacquer:iron,paint,6);
    }
    b.cyl(0,0,0,r*.26,r*.26,.29,iron,steel,'z');
    b.cyl(0,0,.18*side,r*.14,r*.14,.06,silver,steel,'z',12);
    if(driver){
      b.cyl(0,-r*.55,.16*side,.16,.16,.13,brass,steel,'z',12);
      b.shape(new T.RingGeometry(r*.42,r*.83,16,1,.25,2.65),iron,0,0,.075*side,1,1,1,0,side<0?PI:0,0,steel);
    }
    if(encoder){
      b.cyl(0,0,.16*side,r*.55,r*.55,.065,dark,paint,'z');
      for(const start of [0,PI])b.shape(new T.CircleGeometry(r*.53,12,start,PI*.45),'#e0dbc7',0,0,.205*side,1,1,1,0,side<0?PI:0,0,matte);
    }
    b.finish(); return {g,r};
  }
  function locomotive() {
    const body = new T.Group(), b=new Batch(body), wheels=[], rods=[];
    b.box(.3,2.16,0,13.8,.57,2.42,dark,steel);
    b.box(.2,2.68,0,14.1,.26,4.02,red,paint);
    b.box(-4.7,2.91,0,4.15,.26,4.15,black,steel);
    b.cyl(1.15,4.45,0,1.50,1.54,8.7,black,steel,'x',48);
    b.cyl(4.83,4.45,0,1.53,1.53,2.15,'#333b39',steel,'x',48);
    for (const x of [-2.7,-1.2,1.35,3.66,5.86]){
      b.cyl(x,4.45,0,1.55,1.55,.10,x===5.86?iron:brass,steel,'x',48);
      b.cyl(x-.095,4.45,0,1.536,1.536,.045,dark,steel,'x',48);
    }
    b.cyl(5.98,4.45,0,1.38,1.45,.22,iron,steel,'x',48);
    b.ball(6.09,4.45,0,.18,1.28,1.28,black,steel);
    b.cyl(6.28,4.45,0,.33,.33,.09,brass,steel,'x');
    for(const y of [3.91,4.98])b.box(6.23,y,-.74,.13,.12,.78,'#566057',steel);
    b.rod([6.38,4.45,-.41],[6.38,4.45,.41],.060,brass);
    for(let i=0;i<16;i++){
      const a=i*TAU/16;b.cyl(6.15,4.45+1.31*Math.cos(a),1.31*Math.sin(a),.065,.065,.08,silver,steel,'x',8);
    }
    // Flared chimney, steam dome, sand dome, whistle and copper feed lines.
    b.cyl(4.45,5.98,0,.46,.65,.46,black); b.cyl(4.45,6.62,0,.48,.42,1.04,iron);
    b.cyl(4.45,7.25,0,.71,.47,.34,black); b.cyl(4.45,7.46,0,.70,.70,.12,brass);
    b.cyl(4.45,7.535,0,.52,.52,.045,dark);
    for(const x of [-1.55,.9]) {
      b.cyl(x,5.99,0,.58,.68,.43,black); b.ball(x,6.26,0,.57,.47,.57,iron,steel);
      b.cyl(x,5.86,0,.7,.7,.08,brass);
    }
    b.cyl(-2.25,6.45,.68,.11,.11,.77,brass);
    b.cyl(2.45,6.08,0,.31,.13,.35,brass); b.ball(2.45,6.28,0,.15,.15,.15,brass,steel);
    // Open cab windows, pillars and curved sheet-metal roof.
    b.box(-4.75,3.62,0,3.95,1.42,3.72,lacquer);
    b.box(-2.91,4.98,0,.22,3.15,3.68,black);
    b.box(-6.57,3.9,0,.19,1.9,3.67,black);
    for(const side of [-1,1]) {
      const z=side*1.86;
      b.box(-4.74,4.22,z,3.93,.26,.15,brass,steel);
      b.box(-4.7,6.24,z,3.93,.38,.17,lacquer);
      for (const x of [-6.58,-4.91,-3.02]) {
        b.box(x,5.23,z,.17,2,.20,lacquer); b.box(x+.115,5.23,z,.045,1.85,.21,brass);
      }
      for(const x of [-2.3,-.5,1.5,3.55,5.45]) b.rod([x,4.92,z*.75],[x,4.92,z*.94],.06,brass);
      b.rod([-2.58,4.92,z*.94],[5.62,4.92,z*.94],.073,brass);
      b.rod([-2.55,3.52,z*.85],[3.55,3.52,z*.85],.12,'#895a3e');
      for(const x of [-2.1,-1.46,1.96,2.58])b.cyl(x,3.53,z*.85,.153,.153,.11,brass,steel,'x',12);
      for(let x=-2.6;x<5.7;x+=.47)b.ball(x,2.71,side*2.027,.051,.050,.035,'#9d7660',steel);
      for(const y of [3.81,4.04])b.rod([-.6,y,z*.92],[3.69,y,z*.92],.055,'#705139');
      b.rod([3.69,4.04,z*.92],[4.17,2.51,z*.89],.076,'#705139');
      b.cyl(.04,2.14,z*.61,.31,.31,5.34,'#3b4441',steel,'x');
      b.box(.9,2.93,z,9,.16,.68,black,steel);
      b.cyl(4.29,1.98,side*1.60,.55,.55,1.8,iron,steel,'x');
      for(const x of [3.51,5.09]) b.cyl(x,1.98,side*1.6,.56,.56,.14,brass,steel,'x');
      for(const x of [-6.1,-5.1]) b.rod([x,2.74,z],[x,1.09,z],.07,iron);
      for(const y of [1.28,1.83,2.38]) b.box(-5.6,y,z*1.05,1.2,.10,.37,silver);
      for(let x=-6.45;x<-3;x+=.34) b.ball(x,3.08,z+.045*side,.048,.048,.048,brass);
      label(body,-4.7,3.79,z+side*.09,2.2,.62,['19030'],'#592d25','#e8cb8e',side<0?PI:0);
    }
    for(let i=-5;i<=5;i++){
      const z=i*.43;
      b.box(-4.78,6.76-.095*z*z,z,4.74,.17,.465,iron,steel,0,0,-Math.atan(.19*z));
    }
    b.box(-5.73,3.85,-.62,.74,.24,.77,'#654c3a'); b.cyl(-5.73,3.42,-.62,.13,.13,.70,iron);
    b.box(-3.2,4.45,0,.25,1.2,2.6,iron);
    for(const z of [-.52,.32,.9]) b.cyl(-3.38,4.7,z,.22,.22,.10,'#e2d9bd',paint,'x');
    // Pilot bars, lamp housing and front buffer beam.
    b.box(6.54,2.56,0,.48,.51,3.98,red);
    b.box(7.71,.95,0,.19,.18,3.60,red);
    for(let i=-4;i<=4;i++) b.rod([6.59,2.45,i*.35],[7.72,1,i*.43],.080,red,paint);
    b.rod([6.60,2.45,-1.54],[7.72,1,0],.077,iron);
    b.rod([6.60,2.45,1.54],[7.72,1,0],.077,iron);
    for(const z of [-1.41,1.41]) {
      b.cyl(6.96,2.63,z,.19,.17,.55,iron,steel,'x'); b.cyl(7.23,2.63,z,.31,.31,.11,black,steel,'x');
    }
    b.box(5.62,6.06,0,.55,.39,.42,iron);
    b.cyl(5.67,6.47,0,.47,.44,.70,brass,steel,'x');
    b.cyl(6.04,6.47,0,.37,.37,.05,'#fff0b0',paint,'x');
    b.box(6.68,2.93,0,.33,.40,.66,'#234642'); b.cyl(6.86,2.95,0,.105,.105,.035,dark,steel,'x');
    for(const side of [-1,1]){
      for(const x of [-4.15,-1.58,.99]) wheels.push(wheel(body,x,side*1.40,1.22,true));
      for(const x of [3.72,5.44]) wheels.push(wheel(body,x,side*1.38,.69,false));
      const group = new T.Group(), links=new Batch(group); group.position.z=side*1.68;
      links.box(-1.58,0,0,5.47,.24,.15,red,steel);
      links.box(-1.58,.02,side*.075,4.60,.069,.035,silver,steel);
      for (const x of [-4.15,-1.58,.99]) links.cyl(x,0,side*.10,.16,.16,.12,brass,steel,'z',12);
      links.finish(); body.add(group); rods.push(group);
    }
    b.finish();
    return { body,wheels,rods };
  }
  function tender() {
    const body=new T.Group(),shell=new T.Group(), b=new Batch(shell),base=new Batch(body), wheels=[], rng=random(19030);
    body.add(shell);shell.name='Removable tender body';
    base.box(0,1.75,0,7.46,.47,2.45,black,steel);
    base.box(0,2.07,0,7.80,.35,3.90,red);
    b.box(0,3.24,0,7.36,2.08,3.49,'#383c36',steel);
    for(const z of [-1.82,1.82]) {
      const side=Math.sign(z);
      b.box(0,3.53,z,7.43,2.60,.13,black);
      b.box(0,4.87,z,7.64,.16,.23,iron,steel);
      b.box(0,2.58,z+side*.08,7.20,.064,.06,brass);
      for(const x of [-3.59,-1.3,1.3,3.59]) {
        b.box(x,3.56,z+side*.08,.097,2.43,.06,iron,steel);
        for(let y=2.48;y<4.79;y+=.34) b.ball(x,y,z+side*.14,.057,.057,.039,silver);
      }
      label(shell,0,3.62,z+side*.15,2.36,.85,['KAVACH'],'#3d4239','#e4c796',side<0?PI:0);
      for(const x of [-2.48,2.48]) wheels.push(wheel(body,x,side*1.4,3/PI,false,x===2.48&&side===1));
      if(side===1){base.box(2.48,1.92,1.75,.46,.26,.24,'#254b42');base.box(2.48,1.73,1.74,.19,.15,.17,dark);}
    }
    for(const x of [-3.67,3.67]) b.box(x,3.56,0,.16,2.59,3.62,black);
    for(let i=0;i<62;i++) {
      const x=rng()*5.4-3.25,z=rng()*2.96-1.48;
      b.shape(stone,i%2?'#333634':'#44443d',x,4.50+.32*rng(),z,.28+rng()*.30,.23+rng()*.35,.28+rng()*.29,rng(),rng(),rng(),matte);
    }
    const equipment=new T.Group();equipment.name='Four cells and proposed onboard electronics';body.add(equipment);
    const kit=new Batch(equipment);
    for(const z of [-.64,.64])for(const y of [2.80,3.84]){
      kit.cyl(-.91,y,z,.49,.49,4.51,'#a88045',steel,'x');
      kit.cyl(-1.33,y,z,.497,.497,3.65,'#353f40',paint,'x');
      kit.cyl(1.41,y,z,.40,.40,.11,silver,steel,'x');kit.cyl(1.52,y,z,.19,.19,.13,silver,steel,'x');
    }
    kit.box(2.68,3.20,0,1.40,.19,2.62,'#386754');kit.box(2.71,3.40,-.24,.97,.19,1.12,silver);
    for(let i=0;i<9;i++)for(const x of [2.10,3.26])kit.box(x,3.37,-.99+i*.23,.12,.11,.10,brass);
    kit.box(.94,4.23,-.69,1.31,.16,1.12,'#475b72');kit.box(1.05,4.35,-.68,.50,.12,.52,dark);
    for(let i=0;i<3;i++){
      const z=-.60+i*.46,col=['#a14b37','#3f4540','#d2b26b'][i];
      kit.rod([1.47,3.83,z],[1.78,4.34,z+.23],.072,col);kit.rod([1.78,4.34,z+.23],[2.47,3.45,z+.33],.072,col);
    }
    base.box(4.27,2.05,0,1.1,.19,.40,iron);base.cyl(3.91,2.47,.62,.18,.18,.74,dark,steel,'x');
    b.finish();base.finish();kit.finish();return {body,shell,wheels,rods:[]};
  }
  window.RailModel={Batch,steel,paint,matte,stone,random,canvasTexture,label,locomotive,tender};
})();
