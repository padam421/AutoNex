(function () {
  'use strict';
  const T=THREE, {Batch,paint,matte,steel,stone,random,canvasTexture,label}=RailModel;
  const {track,LENGTH,RADIUS,STRAIGHT}=KavachSim, PI=Math.PI;
  const rng=random(4126);
  function surface(parent,g,material) {
    const mesh=new T.Mesh(g,material); mesh.receiveShadow=true; parent.add(mesh); return mesh;
  }
  function gravelTexture(soil) {
    const r=random(soil?91:92);
    const map=canvasTexture(512,512,(c,w,h)=>{
      c.fillStyle=soil?'#ac9870':'#85776a';c.fillRect(0,0,w,h);
      for(let i=0;i<(soil?16000:24000);i++){
        const v=Math.floor(r()*79),x=r()*w,y=r()*h,s=(soil?2:1.2)+r()*(soil?8:4);
        c.fillStyle=soil?'rgba('+[105+v,99+v,68+v,.25]+')':'rgb('+[84+v,76+v,67+v]+')';
        c.beginPath();c.moveTo(x,y);c.lineTo(x+s*.8,y-s*.35);c.lineTo(x+s,y+s*.42);c.lineTo(x+s*.2,y+s*.63);c.fill();
      }
    });
    map.wrapS=map.wrapT=T.RepeatWrapping;return map;
  }
  function trackRibbon(scene,map) {
    const pos=[],uv=[],idx=[];
    const cross=[[-3.0,.055],[-2.08,.30],[2.08,.30],[3.0,.055]];
    for(let i=0;i<=320;i++){
      const s=LENGTH*i/320,p=track(s);
      cross.forEach(([l,y])=>{pos.push(p.x+Math.sin(p.yaw)*l,y,p.z+Math.cos(p.yaw)*l);uv.push(s/7,l/7);});
      if(i) for(let j=0;j<3;j++){const a=(i-1)*4+j;idx.push(a,a+1,a+4,a+1,a+5,a+4);}
    }
    const geom=new T.BufferGeometry();geom.setIndex(idx);geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.computeVertexNormals();
    surface(scene,geom,new T.MeshStandardMaterial({map,roughness:.97}));
  }
  function rails(b) {
    const sleepers=268, count=400;
    for(let i=0;i<sleepers;i++){
      const p=track(i*LENGTH/sleepers);
      b.box(p.x,.361,p.z,.31,.15,3.94,i%4?'#645748':'#756653',matte,p.yaw);
      for(const side of [-1,1]){
        const l=side*1.41,x=p.x+Math.sin(p.yaw)*l,z=p.z+Math.cos(p.yaw)*l;
        b.box(x,.452,z,.27,.052,.43,'#4d4237',steel,p.yaw);
      }
    }
    for(let i=0;i<count;i++){
      const a=track(i*LENGTH/count),c=track((i+1)*LENGTH/count);
      for(const l of [-1.41,1.41]){
        const x=a.x+Math.sin(a.yaw)*l,z=a.z+Math.cos(a.yaw)*l;
        const X=c.x+Math.sin(c.yaw)*l,Z=c.z+Math.cos(c.yaw)*l, yaw=Math.atan2(z-Z,X-x),length=Math.hypot(X-x,Z-z)+.009;
        b.box((x+X)/2,.472,(z+Z)/2,length,.13,.14,'#775940',steel,yaw);
        b.box((x+X)/2,.556,(z+Z)/2,length,.067,.145,'#bfbaaa',steel,yaw);
      }
    }
  }
  function station(scene,b,english='BALOTRA',hindi='बालोतरा',hall='BALOTRA JUNCTION') {
    // Weathered sandstone booking hall and corrugated platform awning.
    b.box(-6,.50,11,48,1,12,'#b7a084',matte);
    b.box(-6,1.025,11,48.2,.10,12.18,'#c6b391',matte);
    for(let i=0;i<48;i++){
      b.box(-29.5+i,.61,17.06,.91,.38,.10,i%2?'#ab614c':'#dfcfae',matte);
      b.box(-29.5+i,1.09,16.45,.93,.025,.18,'#e6c261',matte);
    }
    const cream='#d6b98c', stoneRed='#9d634a', timber='#49655e', trim='#edcf9c';
    b.box(-8,4.50,7.0,29,6.8,5.8,cream,matte);
    b.box(-8,1.76,7.0,29.1,1.26,5.91,stoneRed,matte);
    b.box(-8,7.80,7.0,29.6,.41,6.25,trim);b.box(-8,8.16,7.0,30,.34,6.54,stoneRed);
    for(let k=0;k<7;k++){
      const x=-20.35+k*4.12;
      b.box(x,3.38,9.96,2.45,4.54,.08,stoneRed);
      b.box(x,3.32,10.02,2.08,4.19,.09,timber);b.box(x,5.62,10.04,2.68,.20,.23,trim);
      b.box(x,3.15,10.10,.07,3.82,.06,'#293c38');
      for(const off of [-.49,.49]) {
        b.box(x+off,4.44,10.10,.77,1.45,.055,'#364b48');
        for(let i=0;i<4;i++) b.box(x+off,3.91+i*.32,10.15,.80,.054,.07,'#748079');
      }
      b.box(x+1.82,4.49,10.07,.46,6.8,.38,trim);
    }
    for(const x of [-23.4,-15.1,-6.8,1.5,8.0]) {
      b.box(x,4.34,14.30,.25,6.45,.25,timber,steel);
      b.box(x,1.60,14.30,.46,1,.46,stoneRed);
      for(const dx of [-1.02,1.02]) b.rod([x,6.05,14.3],[x+dx,7.16,14.3],.105,timber);
      b.rod([x,6.10,14.3],[x,7.49,12.49],.1,timber);
    }
    b.box(-7.9,7.57,12.26,33.8,.21,5.83,'#71877d',steel,0,0,.12);
    b.box(-7.9,7.17,15.13,33.84,.33,.18,'#49605a');
    for(let x=-24.72;x<8.9;x+=.42) b.rod([x,7.32,15.08],[x,8.02,9.39],.065,'#89968a',steel,5);
    for(const x of [-18,1.5]){
      b.box(x,1.78,12.86,3.2,.18,.85,'#77503c');
      b.box(x,2.44,12.48,3.29,.52,.11,'#876144');
      for(const ox of [-1.25,1.25]) b.box(x+ox,1.42,12.84,.16,.72,.65,'#484e46');
    }
    for(const x of [10.8,16.6]) b.box(x,3.47,14.1,.19,4.84,.19,'#483e32',steel);
    b.box(13.7,5.66,14.1,6.7,2.13,.19,'#d6a639');
    label(scene,13.7,5.67,14.21,6.60,2.04,[hindi,english],'#e5b13d','#302e25');
    label(scene,-7.9,8.78,9.68,8.1,1.17,[hall],'#dfbf84','#534028');
    b.box(-7.9,8.75,9.51,8.29,1.38,.28,stoneRed);
    // Latticed water tower with riveted tank, access ladder and pipework.
    const tx=-30,tz=2;
    for(const x of [-2.15,2.15]) for(const z of [-2.15,2.15]){
      b.box(tx+x,5.4,tz+z,.31,10.8,.31,'#4c534b',steel);
      b.rod([tx+x,1,tz+z],[tx-x,9.7,tz+z],.105,'#5c645b');
      b.rod([tx+x,1,tz+z],[tx+x,9.7,tz-z],.105,'#5c645b');
    }
    b.cyl(tx,11.9,tz,3.69,3.61,3.76,'#687b74'); b.cyl(tx,14.09,tz,.28,3.86,.80,'#66726b');
    for(const y of [10.08,11.11,12.76,13.79]) b.cyl(tx,y,tz,3.73,3.73,.13,'#4a5853');
    for(const off of [-.41,.41]) b.rod([tx+off,.1,tz+3.73],[tx+off,14.2,tz+3.73],.07,'#625849');
    for(let y=.4;y<14;y+=.65)b.rod([tx-.41,y,tz+3.73],[tx+.41,y,tz+3.73],.064,'#625849');
  }
  function leafMap() {
    const r=random(813);
    return canvasTexture(256,256,(c)=>{
      // Small clustered leaves with broken silhouettes and warm sunlit crowns.
      for(let j=0;j<140;j++){
        const a=r()*PI*2,rad=Math.sqrt(r()), x=128+Math.cos(a)*rad*102,y=135+Math.sin(a)*rad*87;
        for(let i=0;i<24;i++){
          const v=r(),xx=x+(r()-.5)*30,yy=y+(r()-.5)*24;
          c.fillStyle=['#454e36','#566043','#70754b','#838956','#999b65'][Math.min(4,Math.floor(v*3.6+(.5-yy/256)*2+.6))] || '#566043';
          c.beginPath();c.ellipse(xx,yy,1.3+r()*4,.9+r()*2.6,-.6,0,2*PI);c.fill();
        }
      }
    });
  }
  function vegetation(scene,b){
    const foliage=new T.MeshLambertMaterial({map:leafMap(),alphaTest:.41,side:T.DoubleSide});
    const leaves=[],grass=[],r=random(381);
    function tree(x,z,size) {
      const trunk='#695643';
      b.rod([x,0,z],[x+.3*size,2.7*size,z],.28*size,trunk,matte);
      for(let i=0;i<5;i++){
        const a=i*PI*.4+r()*.35, dx=Math.cos(a)*(1+r()*1.65)*size,dz=Math.sin(a)*(1+r()*1.65)*size;
        const y=(3.45+r()*1.1)*size;
        b.rod([x+.2*size,1.55*size,z],[x+dx,y,z+dz],.13*size,trunk,matte);
        leaves.push([x+dx,y+.63*size,z+dz,(4+r())*size,2.9*size,a]);
      }
    }
    [[-34,12,1.76],[21,6,1.56],[-16,-4,1.67],[33,1,1.8],[47,24,1.34],[-45,31,1.75],[23,-35,1.7],[-35,-36,1.6]].forEach(p=>tree(...p));
    for(let i=0;i<125;i++){
      const a=r()*PI*2,d=63+r()*97;tree(Math.cos(a)*d,Math.sin(a)*d,.8+1.1*r());
    }
    const m=new T.Object3D(), leafInst=new T.InstancedMesh(new T.PlaneGeometry(1,1),foliage,leaves.length*2);
    leaves.forEach(([x,y,z,w,h,angle],i)=>{
      for(let j=0;j<2;j++){
        m.position.set(x,y,z);m.rotation.set(0,angle+j*PI/2,0);m.scale.set(w,h,1);m.updateMatrix();leafInst.setMatrixAt(i*2+j,m.matrix);
      }
    });
    leafInst.castShadow=true;leafInst.receiveShadow=true;scene.add(leafInst);
    for(let i=0;i<6700;i++){
      const x=(r()-.5)*156,z=(r()-.5)*113;
      const railDist=Math.abs(Math.hypot(Math.max(0,Math.abs(x)-STRAIGHT/2),z)-RADIUS);
      if(railDist<3.2 || (x>-31 && x<19 && z>3 && z<18) || (x>-12 && x<12 && z>-19&&z<-6)) continue;
      const h=.19+r()*.64;
      for(let j=0;j<3;j++)grass.push(x-.08,.05,z,x+.09,.05,z+.04,x+(r()-.5)*.75,h*r()+.15,z+(r()-.5)*.7);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(grass,3));
    surface(scene,g,new T.MeshBasicMaterial({color:'#8e8359',side:T.DoubleSide}));
  }
  function horizon(scene,b) {
    // Continuous layered ridges avoid a hard edge as the operator orbits the loop.
    for(let layer=0;layer<2;layer++){
      const pts=[],idx=[],r=155+layer*48;
      for(let i=0;i<=320;i++){
        const a=i*PI/160, h=5+layer*7+3*Math.sin(a*5+layer)+3*Math.sin(a*11)+2*Math.cos(a*19+.4)+Math.sin(a*43);
        pts.push(r*Math.cos(a),-.5,r*Math.sin(a),r*Math.cos(a),h,r*Math.sin(a));
        if(i) {const j=(i-1)*2;idx.push(j,j+1,j+2,j+1,j+3,j+2);}
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);
      surface(scene,g,new T.MeshBasicMaterial({color:layer?'#aaa58e':'#93947e',side:T.DoubleSide}));
    }
    for(let i=0;i<32;i++){
      const x=-121+rng()*234,z=-38-rng()*29,w=4+rng()*8,h=2.8+rng()*2.8;
      const c=['#cbb08b','#d0ab88','#d8c299','#c2ab8d'][i%4];
      b.box(x,h/2,z,w,h,4.9,c,matte);b.box(x,h,z,w+.3,.24,5.2,'#a08569',matte);
      b.box(x+1,1.05,z+2.47,1.23,2.1,.09,'#536459',matte);
      b.box(x-1.3,1.87,z+2.48,.94,.94,.09,'#656c5d',matte);
    }
    for (let i=-3;i<=3;i++){
      const x=i*17,z=-30;
      b.cyl(x,4.15,z,.13,.21,8.3,'#705e4a',matte,'y',8);
      b.box(x,7.9,z,.22,.23,2.65,'#64533f');
      for(const dz of [-1,0,1]){
        b.cyl(x,8.17,z+dz,.12,.13,.34,'#c0bfa9');
        if(i<3){
          for(let k=0;k<5;k++) {
            const p=k/5,q=(k+1)/5;
            b.rod([x+17*p,8.34-2.2*p*(1-p),z+dz],[x+17*q,8.34-2.2*q*(1-q),z+dz],.022,'#514b41',matte,4);
          }
        }
      }
    }
  }
  function electronics(scene,b) {
    const x=0,z=-13;
    b.box(x,1.22,z,14.5,.42,5.6,'#e2d8bd',matte);
    for(const dx of [-6.4,6.4]) for(const dz of [-2,2]) b.cyl(dx,.58,z+dz,.2,.24,1.17,'#807465');
    b.box(-1.2,1.58,z,4.2,.16,2.12,'#274e48');
    b.box(-.77,1.78,z,1.74,.24,1.47,'#afbab5');
    for(let i=0;i<14;i++) for(const dz of [-.95,.95])b.box(-3+i*.27,1.76,z+dz,.1,.18,.11,'#c3a96f');
    b.box(3.64,2.17,z,.19,1.62,3.02,'#235569');
    for(const dz of [-.72,.72]){
      b.cyl(3.96,2.25,z+dz,.62,.62,.57,'#adbbb6',steel,'x');
      b.cyl(4.26,2.25,z+dz,.44,.44,.04,'#343f3d',steel,'x');
      for(let i=-2;i<=2;i++)b.rod([4.289,2.25+i*.14,z+dz-.24],[4.289,2.25+i*.14,z+dz+.24],.022,'#abb2a6');
    }
    b.box(-5.18,2.81,z,1.62,2.79,.19,'#284737');
    b.box(-5.18,3.51,z-.16,.84,.81,.23,'#242c2e');
    b.cyl(-5.18,3.51,z-.37,.31,.31,.27,'#253134',steel,'z');
    b.box(1.08,1.61,z+1.64,1.8,.14,.81,'#356e74');
    b.cyl(1.78,1.90,z+1.64,.31,.31,.46,'#b4b7a8');b.cyl(1.78,2.15,z+1.64,.18,.18,.06,'#373f3b');
    b.box(-3.7,1.61,z+1.87,1.74,.15,.67,'#345c4c');
    for(const dx of [-4.16,-3.68])b.ball(dx,1.79,z+1.88,.17,.19,.17,dx===-4.16?'#3e3061':'#b2aca0');
    for(let i=0;i<4;i++){
      const col=['#9c4a38','#d5a755','#364346','#607b65'][i];
      b.rod([-1.7+i*.18,1.78,z-.97],[.3+i*.25,1.64,z-1.64-i*.08],.053,col);
      b.rod([.3+i*.25,1.64,z-1.64-i*.08],[3.17+i*.18,1.77,z-.42],.053,col);
    }
    label(scene,-.74,1.23,z+2.82,5.78,.36,['MAIN   /   ESP32'],'#45594c','#ece2bf');
    const lamp=new T.Mesh(new T.SphereGeometry(.28,12,8),new T.MeshStandardMaterial({color:'#7b4a36'}));
    lamp.position.set(5.67,1.83,z+.58);scene.add(lamp);
    const card=new T.Group(),tb=new Batch(card);
    tb.box(0,1.32,0,2.24,2.64,.17,'#d6c9ae');tb.box(0,.10,0,2.7,.20,1.36,'#7a7162');tb.finish();
    scene.add(card);
    const imu=new T.Group(),ib=new Batch(imu);ib.box(0,0,0,1.56,.14,1.2,'#305f79');ib.box(0,.12,0,.48,.10,.5,'#303432');
    for(let i=0;i<5;i++)ib.box(-.56+i*.27,.12,.45,.1,.1,.12,'#c7ad77');
    ib.finish();imu.position.set(-.75,1.71,z+1.82);scene.add(imu);
    const irCard=new T.Group(),irb=new Batch(irCard);irb.box(0,0,0,1.45,.11,.92,'#f0e9d1');irb.finish();irCard.position.set(-3.94,2.48,z+1.84);scene.add(irCard);
    return {lamp,card,imu,irCard};
  }
  function landscape(scene) {
    const scenery=new T.Group();scene.add(scenery);
    const groundMap=gravelTexture(true);groundMap.repeat.set(120,120);
    const ground=surface(scenery,new T.PlaneGeometry(650,650),new T.MeshStandardMaterial({map:groundMap,roughness:1}));
    ground.rotation.x=-PI/2; trackRibbon(scene,gravelTexture(false));
    const b=new Batch(scene,18);rails(b);
    const decor=new Batch(scenery,30);station(scenery,decor);horizon(scenery,decor);vegetation(scenery,decor);decor.finish();
    const benchGroup=new T.Group();benchGroup.position.x=-19;scene.add(benchGroup);
    const benchBatch=new Batch(benchGroup),bench=electronics(benchGroup,benchBatch);benchBatch.finish();b.finish();
    const table=new T.Group(), wood=new Batch(table);
    wood.box(0,-.81,0,108,1.6,63,'#d5c9ab',matte);
    wood.box(0,-1.83,0,108.4,.48,63.4,'#99774f',matte);
    wood.box(0,-11,0,620,1,620,'#847f72',matte);
    for(const x of [-47,47])for(const z of [-26,26])wood.box(x,-6,z,2.5,9,2.5,'#977651',matte);
    wood.finish(); table.visible=false;scene.add(table);
    const block=new T.Group(),c=new Batch(block);
    c.box(0,1.6,0,.78,2.1,3.45,'#b98238',paint);
    for(const z of [-1.26,0,1.26]) c.box(-.41,1.6,z,.06,1.9,.45,'#4b4335',paint,0,0,0.3);
    c.box(0,.65,0,1.4,.2,3.63,'#675847');c.finish();scene.add(block);
    return {...bench,block,scenery,table};
  }
  window.RailLandscape=landscape;
  window.RailScenery={station,gravelTexture,leafMap};
})();
