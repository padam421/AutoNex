(function () {
  'use strict';
  const T=THREE,{Batch,paint,steel,label}=RailModel;
  const glass='#244453', rubber='#262d30', alloy='#bbc1b9', ivory='#e6e4d6';
  const liveries=[
    {body:'#a84234',stripe:'#f1c98e',roof:'#9c9e90',ink:'#502c22'},
    {body:'#447e80',stripe:'#ecca8d',roof:'#a9b4aa',ink:'#213e42'},
    {body:'#d8e0de',stripe:'#686095',roof:'#adbac4',ink:'#3e3a58'}
  ];
  function bogies(b,length) {
    b.box(0,1.04,0,length-.8,.38,2.58,'#343d3d',steel);
    b.box(.5,.78,0,4.8,.60,1.72,'#56605a',steel);
    for(const x of [-1,1].map(s=>s*(length/2-3.1))){
      b.box(x,.68,0,3.13,.46,2.20,rubber,steel);
      for(const axle of [-1.03,1.03]){
        for(const side of [-1,1]){
          b.cyl(x+axle,.64,side*.84,.47,.47,.23,'#555a56',steel,'z',16);
          b.cyl(x+axle,.64,side*.97,.29,.29,.10,'#84847b',steel,'z',12);
          b.box(x+axle,.77,side*1.11,.51,.34,.21,'#393f3d',steel);
        }
      }
    }
  }
  function coach(id) {
    const g=new T.Group(),b=new Batch(g),c=liveries[id],length=19;
    bogies(b,length);
    b.box(0,2.46,0,length,2.54,3.04,c.body);
    b.box(0,3.67,0,length-.08,.29,2.94,c.roof,steel);
    b.box(0,3.88,0,length-.40,.25,2.65,c.roof,steel);
    for(const side of [-1,1]){
      const z=side*1.53;
      b.box(0,2.04,z,length-.10,.13,.035,c.stripe);
      for(let i=0;i<9;i++){
        const x=-6.54+i*1.64;
        b.box(x,2.9,z,1.38,.86,.052,id===2?c.ink:'#b5beb3');
        b.box(x,2.91,z+side*.035,1.25,.70,.034,glass);
        b.box(x+.12,2.90,z+side*.056,.042,.69,.021,'#839695');
      }
      for(const x of [-8.35,8.35]){
        b.box(x,2.47,z,1.12,2.40,.047,c.ink);
        b.box(x,2.52,z+side*.03,.99,2.19,.035,c.body);
        b.box(x,2.95,z+side*.063,.62,.61,.04,glass);
        for(const dx of [-.57,.57])b.rod([x+dx,1.35,z+side*.11],[x+dx,2.43,z+side*.11],.035,alloy);
      }
    }
    for(const x of [-9.58,9.58])b.box(x,2.28,0,.29,1.92,1.46,rubber);
    for(const x of [-4.8,4.8])b.box(x,4.08,0,1.7,.22,1.12,'#84938f');
    b.finish(false);return g;
  }
  // A lofted nose keeps the premium unit's windshield and taper continuous.
  function nose(group,sections) {
    const pos=[],colors=[],indices=[];
    const swatches=['#c1c9c6','#dce3df','#444862','#243f53','#566d81','#243f53','#444862','#dce3df'];
    for(let i=0;i<sections.length-1;i++){
      const ring=([x,w,roof])=>[[x,1.22,-w*.72],[x,1.22,w*.72],[x,1.71,w],[x,2.76,w],[x,roof,w*.63],[x,roof,-w*.63],[x,2.76,-w],[x,1.71,-w]];
      const a=ring(sections[i]),b=ring(sections[i+1]);
      for(let j=0;j<8;j++){
        const k=(j+1)%8,n=pos.length/3,tint=new T.Color(swatches[j]);
        for(const p of [a[j],b[j],b[k],a[k]]){pos.push(...p);colors.push(tint.r,tint.g,tint.b);}
        indices.push(n,n+1,n+2,n,n+2,n+3);
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
    group.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,metalness:.3,roughness:.45,side:T.DoubleSide})));
  }
  function powerCar(id) {
    const g=new T.Group(),b=new Batch(g),c=liveries[id];
    bogies(b,18.2);
    if(id===1){
      b.box(-.05,2.64,0,18.10,2.86,3.12,'#e0d3b0');
      b.box(-.05,3.98,0,17.93,.30,2.96,'#687771',steel);
      for(const side of [-1,1]){
        const z=side*1.57;
        b.box(0,2.18,z,17.96,.64,.039,c.body);
        for(const x of [-6.8,6.8])b.box(x,3.20,z,1.39,.88,.082,glass);
        for(const x of [-3.78,-1.39,1.0,3.4]){
          b.box(x,3.03,z,1.78,.75,.08,'#41504d');
          for(let j=0;j<5;j++)b.box(x,2.74+j*.14,z+side*.06,1.67,.046,.042,'#7b8880');
        }
        label(g,.3,2.14,z+side*.034,4.65,.40,['DESERT SUPERFAST'],'#3f6969','#f4deac',side<0?Math.PI:0);
      }
      for(const z of [-.74,.74]){
        b.box(9.04,3.28,z,.10,.84,1.21,glass);
        b.box(9.13,2.16,z,.13,.22,.36,'#fff4b5');
      }
      b.box(9.07,2.54,0,.14,.18,3.00,c.body);
      for(const x of [-5,4]){
        b.box(x,4.21,0,2.73,.18,1.54,'#4e5755');
        for(const z of [-.46,.46]){
          b.rod([x-1,4.38,z],[x+.96,5.09,z],.07,'#615d53');
          b.rod([x+.96,5.09,z],[x-.28,5.77,z],.065,'#615d53');
        }
        b.box(x-.28,5.8,0,.15,.09,1.96,'#5c625b');
      }
    }else{
      b.box(-2.62,2.53,0,12.90,2.62,3.08,c.body);
      b.box(-2.65,3.86,0,12.79,.26,2.65,c.roof,steel);
      nose(g,[[3.81,1.54,3.97],[5.32,1.51,3.87],[7.44,1.23,3.13],[9.07,.78,2.26],[9.48,.045,1.92]]);
      for(const side of [-1,1]){
        const z=side*1.55;
        b.box(-2.64,2.92,z,12.85,.93,.055,c.ink);
        for(let i=0;i<7;i++)b.box(-7.86+i*1.62,2.95,z+side*.034,1.28,.63,.046,glass);
        b.box(-2.62,1.70,z,12.85,.18,.055,c.stripe);
        b.ball(8.54,2.29,side*.84,.38,.10,.075,'#fff1bc');
        label(g,-2.08,2.02,z+side*.05,3.62,.42,['THAR PREMIUM'],'#d8e0de','#4a4969',side<0?Math.PI:0);
      }
    }
    b.finish(false);return g;
  }
  function build(id,scene){
    const cars=[];
    function add(g,offset){scene.add(g);cars.push({g,offset});}
    let engine,tender;
    if(id===0){
      engine=RailModel.locomotive();tender=RailModel.tender();
      engine.body.scale.set(1.25,.66,.60);tender.body.scale.set(1.25,.66,.60);
      add(engine.body,9.8);add(tender.body,23.80);
    }else add(powerCar(id),9.5);
    const prototype=coach(id),count=id===0?3:id===1?4:5;
    for(let i=0;i<count;i++)add(i?prototype.clone():prototype,(id===0?38.67:29.0)+i*19.75);
    return {cars,engine,tender};
  }
  window.CorridorStock={build};
})();
