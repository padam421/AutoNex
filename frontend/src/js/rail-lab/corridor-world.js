(function () {
  'use strict';
  const T=THREE, {Batch,paint,matte,steel,random,label}=RailModel;
  const {END,MID,ENTRY,IN_LOOP,EXIT,MERGE,mainRoutes,loopRoute,stations}=RailCorridor;
  const center=mainRoutes[1], PI=Math.PI;
  let leaves;
  function plantCrowns(parent,crowns){
    if(!leaves)leaves=new T.MeshLambertMaterial({map:RailScenery.leafMap(),alphaTest:.42,side:T.DoubleSide});
    const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),leaves,crowns.length*2),obj=new T.Object3D();
    crowns.forEach(([x,y,z,w,h],i)=>{for(let j=0;j<2;j++){
      obj.position.set(x,y,z);obj.scale.set(w,h,1);obj.rotation.y=i*.97+j*PI/2;obj.updateMatrix();mesh.setMatrixAt(i*2+j,obj.matrix);
    }});parent.add(mesh);
  }
  const pieces=[
    [center,-400,END+350],[mainRoutes[0],-400,850],[mainRoutes[2],-400,850],
    [loopRoute,ENTRY,MERGE],[mainRoutes[0],END-1000,END+350],[mainRoutes[2],END-1000,END+350]
  ];
  function ribbon(scene,route,a,b,offset,width,y,material,uvScale){
    const intervals=Math.max(1,Math.ceil((b-a)/25)),pos=[],uv=[],index=[];
    for(let i=0;i<=intervals;i++){
      const k=a+(b-a)*i/intervals,p=route.at(k);
      for(const side of [-1,1]){
        const l=offset+side*width/2;
        pos.push(p.x+Math.sin(p.yaw)*l,y,p.z+Math.cos(p.yaw)*l);
        uv.push(k/uvScale,side*width/(2*uvScale));
      }
      if(i){const n=i*2-2;index.push(n,n+1,n+2,n+1,n+3,n+2);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
    scene.add(new T.Mesh(g,material));
  }
  function railway(scene) {
    const ballast=new T.MeshLambertMaterial({map:RailScenery.gravelTexture(false)});
    const metal=new T.MeshStandardMaterial({color:'#b1aca2',metalness:.50,roughness:.52});
    pieces.forEach(([route,lo,hi],piece)=>{
      for(let a=lo;a<hi;a+=1000){
        const b=Math.min(hi,a+1000);
        ribbon(scene,route,a,b,0,4.4,.033+piece*.001,ballast,2.8);
        for(const o of [-.838,.838])ribbon(scene,route,a,b,o,.12,.20+piece*.001,metal,1);
      }
    });
    // Only sleepers close enough to resolve occupy instance buffers.
    const ties=new T.InstancedMesh(new T.BoxGeometry(.26,.12,2.77),new T.MeshLambertMaterial({color:'#746b57'}),3400);
    ties.instanceMatrix.setUsage(T.DynamicDrawUsage);ties.frustumCulled=false;scene.add(ties);
    let lastTile=-Infinity;
    const m=new T.Object3D();
    return focus=>{
      const tile=Math.floor(focus/110)*110;
      if(tile===lastTile)return;lastTile=tile;let count=0;
      for(const [route,lo,hi] of pieces){
        const start=Math.ceil(Math.max(lo,tile-295)/.65),end=Math.floor(Math.min(hi,tile+390)/.65);
        for(let i=start;i<=end;i++){
          const p=route.at(i*.65);
          m.position.set(p.x,.111,p.z);m.rotation.y=p.yaw;m.updateMatrix();ties.setMatrixAt(count++,m.matrix);
        }
      }
      ties.count=count;ties.instanceMatrix.needsUpdate=true;
    };
  }
  function station(scene,st,index) {
    const place=center.at(st.km),group=new T.Group();group.position.set(place.x,0,place.z);group.rotation.y=place.yaw;scene.add(group);
    const b=new Batch(group),hall=new T.Group();
    const near=index===1?0:-9;hall.position.set(-1,0,near-20.4);group.add(hall);
    const hb=new Batch(hall);RailScenery.station(hall,hb,st.name.toUpperCase(),st.hindi,st.name.toUpperCase());hb.finish(false);
    const edge=near-2.3;
    b.box(-61,.34,edge-3.8,205,.68,7.4,'#bb9b77',matte);
    b.box(-61,.72,edge-3.8,205.4,.12,7.5,'#d3bb97',matte);
    b.box(-61,.795,edge-.54,205,.025,.21,'#efc46d');
    for(let x=-161;x<42;x+=2)b.box(x,.43,edge-.046,1.83,.24,.13,x%4===-1?'#9e5845':'#d6c1a0');
    for(let x=-145;x<17;x+=24){
      b.box(x,2.66,edge-3.1,.16,3.76,.16,'#53655a',steel);
      b.box(x,4.70,edge-3.1,11.2,.15,4.52,'#68877e',steel,0,0,.075);
      b.box(x,1.23,edge-3.3,2.8,.15,.7,'#956c4b');b.box(x,1.54,edge-3.62,2.8,.48,.09,'#8a6044');
    }
    // A second platform serves the waiting local by the passing loop.
    const outside=index===1?13.15:12.05;
    b.box(-54,.33,outside+2,166,.66,4.0,'#ae977b',matte);
    b.box(-54,.71,outside+2,166.2,.11,4.05,'#d1ba99',matte);
    b.box(-54,.78,outside+.45,166,.02,.16,'#dfb95e');
    for(const x of [-100,-36,29]){
      b.cyl(x,4.0,outside+3.8,.105,.15,8,'#59665b',steel,'y',8);
      b.rod([x,7.75,outside+3.8],[x,8.01,outside+1.6],.08,'#6e7567');
      b.box(x,7.95,outside+1.5,.58,.12,.85,'#ddd5b7');
    }
    for(const x of [-130,34]){
      for(const dx of [-2.4,2.4])b.box(x+dx,2.34,edge-2.15,.16,3.37,.16,'#4b493a');
      b.box(x,3.64,edge-2.15,5.45,1.74,.15,'#c59c45');
      label(group,x,3.64,edge-2.06,5.40,1.68,[st.hindi,st.name.toUpperCase()],'#edbf5f','#36372e');
    }
    const rng=random(608+index),crowns=[];
    for(let i=0;i<38;i++){
      const x=-170+rng()*268,z=near-27-rng()*35,h=5+rng()*5;
      if(x>-27&&x<21&&z>near-34)continue;
      b.cyl(x,h*.29,z,.13,.31,h*.58,'#6b5543',matte,'y',7);
      for(let j=0;j<4;j++){
        const a=j*PI/2+rng()*.4,dx=Math.cos(a)*h*.22,dz=Math.sin(a)*h*.22;
        b.rod([x,h*.31,z],[x+dx,h*.75,z+dz],.16,'#665441',matte,6);
        crowns.push([x+dx,h*.76,z+dz,h*.83,h*.55]);
      }
    }
    for(let i=0;i<28;i++){
      const x=-141+rng()*154,z=i%2?outside+2.3:edge-2-rng();
      const coat=['#a46b45','#587f76','#ba9360','#8988a2','#ab5b45','#7388a0'][i%6];
      b.cyl(x,1.72,z,.20,.17,.62,coat,matte,'y',7);
      b.ball(x,2.23,z,.13,.16,.13,'#947455',matte);
      for(const dx of [-.095,.095])b.rod([x+dx,.81,z],[x+dx,1.45,z],.07,'#424b4b',matte,5);
    }
    for(let i=0;i<12;i++){
      const x=-158+i*16,z=near-53-rng()*13,w=6+rng()*6;
      b.box(x,2.1,z,w,4.2,6.4,i%3?'#cfb192':'#cebd9e',matte);b.box(x,4.35,z,w+.45,.31,6.80,'#a4856c',matte);
      b.box(x-1.5,1.35,z+3.23,1.33,2.70,.09,'#546c63');b.box(x+1.5,2.15,z+3.23,1.32,1.28,.10,'#6b796c');
    }
    for(let x=-170;x<60;x+=4.8){
      b.box(x,.85,outside+6.1,.12,1.7,.13,'#7d7766',matte);
      b.box(x+2.4,1.35,outside+6.1,4.8,.065,.07,'#868473',matte);
      b.box(x+2.4,.63,outside+6.1,4.8,.065,.07,'#868473',matte);
    }
    plantCrowns(group,crowns);
    b.finish(false);
    return group;
  }
  function signals(scene){
    const lamps=[];
    for(const [k,route,side] of [[10520,center,-1],[MID+40,loopRoute,1],[MERGE+190,center,-1]]){
      const p=route.at(k),g=new T.Group(),b=new Batch(g);
      g.position.set(p.x,0,p.z+side*2.7);scene.add(g);
      b.cyl(0,2.0,0,.11,.15,4.0,'#656e66',steel,'y',8);
      b.box(0,4.19,0,.36,1.87,.65,'#2b3533');b.box(0,.10,0,.75,.2,.75,'#b3a68c');
      for(let y=.55;y<3.9;y+=.35)b.rod([.03,y,.27],[.03,y,.65],.035,'#545c52');
      b.finish(false);
      const lampsAtPost=['#c44835','#e5ad4d','#64c08b'].map((color,i)=>{
        const m=new T.Mesh(new T.SphereGeometry(.19,9,6),new T.MeshBasicMaterial({color}));
        m.scale.x=.35;m.position.set(-.23,4.68-i*.50,0);g.add(m);return m;
      });
      lamps.push(lampsAtPost);
    }
    let previous='';
    return sim=>{
      const local=sim.trains[0],held=sim.plan==='loop'&&local.arrB!==null&&local.depB===null;
      const aspects=[sim.plan==='loop'&&local.k<IN_LOOP?1:2,held?0:2,2];
      if(String(aspects)===previous)return;previous=String(aspects);
      lamps.forEach((post,i)=>post.forEach((bulb,j)=>bulb.material.color.set(j===aspects[i]?['#ed5841','#ffd275','#81f1a1'][j]:'#373e36')));
    };
  }
  function surroundings(scene){
    const map=RailScenery.gravelTexture(true);map.repeat.set(5200,650);
    const ground=new T.Mesh(new T.PlaneGeometry(58000,8400),new T.MeshLambertMaterial({color:'#fff3d9',map}));
    ground.rotation.x=-PI/2;ground.position.set(END/2,-.045,0);scene.add(ground);
    const rng=random(1407);
    for(let start=-400;start<END+500;start+=800){
      const group=new T.Group(),b=new Batch(group),crowns=[];
      const mid=center.at(start+400);group.position.set(mid.x,0,mid.z);scene.add(group);
      for(let n=0;n<34;n++){
        const k=start+rng()*800,p=center.at(k);
        const side=(rng()<.5?-1:1)*(20+rng()*165);
        const x=p.x-mid.x+Math.sin(p.yaw)*side,z=p.z-mid.z+Math.cos(p.yaw)*side;
        if(stations.some(s=>Math.abs(k-s.km)<188)&&Math.abs(side)<55)continue;
        const h=3.3+rng()*4.2;
        b.cyl(x,h*.30,z,.16,.35,h*.60,'#715e47',matte,'y',6);
        for(const dx of [-1,1]){
          b.rod([x,h*.32,z],[x+dx*.23*h,h*.78,z],.115,'#6d5946',matte,5);
          crowns.push([x+dx*h*.22,h*.81,z,h*.88,h*.57]);
        }
      }
      for(let j=0;j<70;j++){
        const k=start+rng()*800,p=center.at(k),side=(rng()<.5?-1:1)*(14+rng()*38);
        if(stations.some(s=>Math.abs(k-s.km)<170)&&Math.abs(side)<34)continue;
        const h=.55+rng();
        crowns.push([p.x-mid.x+Math.sin(p.yaw)*side,h*.47,p.z-mid.z+Math.cos(p.yaw)*side,h*2.3,h]);
      }
      plantCrowns(group,crowns);
      // Lineside wire and stanchions follow the same curved centreline as the rails.
      for(let k=start;k<start+800;k+=50){
        const p=center.at(k),q=center.at(k+50),x=p.x-mid.x,z=p.z-mid.z;
        const yard=stations.some(s=>Math.abs(k-s.km)<1150);
        const off=yard?-13.8:-3.65;
        b.box(x,3.33,z+off,.21,6.66,.23,'#717c70',steel);
        b.rod([x,6.39,z+off],[x,6.26,z+.22],.085,'#727a6f');
        b.rod([x,5.0,z+off],[x,6.21,z-1],.062,'#68776e');
        b.rod([x,5.96,z],[q.x-mid.x,5.96,q.z-mid.z],.026,'#55584c',matte,4);
      }
      for(let i=0;i<3;i++){
        const x=(rng()-.5)*680,z=(rng()<.5?-1:1)*(100+rng()*130),w=5+rng()*12;
        b.box(x,2.0,z,w,4,6,'#c1a783',matte);b.box(x,4.17,z,w+.6,.35,6.6,'#a58868',matte);
        b.box(x+1,1.29,z+3.04,1.6,2.58,.08,'#54675e');
      }
      for(const side of [-1,1]){
        const positions=[],idx=[],offset=side*(620+rng()*60);
        for(let j=0;j<=24;j++){
          const dx=j*35-420,coord=start+dx;
          const h=24+15*Math.sin(coord/280)+12*Math.cos(coord/149)+3*Math.sin(coord/42);
          positions.push(dx,-2,offset,dx,h,offset+side*44,dx,h*.65,offset+side*106);
          if(j){const k=(j-1)*3;idx.push(k,k+1,k+3,k+1,k+4,k+3,k+1,k+2,k+4,k+2,k+5,k+4);}
        }
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(idx);
        group.add(new T.Mesh(g,new T.MeshBasicMaterial({color:side<0?'#a0a18e':'#ada58d',side:T.DoubleSide})));
      }
      b.finish(false);
    }
  }
  function build(scene){
    const sleepers=railway(scene);surroundings(scene);
    stations.forEach((s,i)=>station(scene,s,i));
    const signal=signals(scene);return {sleepers,signal};
  }
  window.CorridorWorld={build};
})();
