const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Session,Dispatch,services,mainRoutes,loopRoute,MID,END,IN_LOOP,MERGE,GAP,DWELL}=require('../src/js/rail-lab/corridor');

function finish(sim){
  const deadline=sim.time+18000;
  while(!sim.complete&&sim.time<deadline)sim.tick();
  assert.ok(sim.complete);
}
function assertForecast(sim,prediction){
  finish(sim);
  sim.trains.forEach((t,i)=>{
    assert.equal(t.arrB,prediction[i].b);
    assert.equal(t.arrC,prediction[i].c);
    assert.equal(t.depB,prediction[i].departure);
    assert.equal(t.pass,prediction[i].pass);
    assert.equal(t.loopEntry,prediction[i].loopEntry);
    assert.equal(t.v,0);
  });
}
test('station chainages, path length and train poses use the same geometry',()=>{
  assert.ok(Math.abs(mainRoutes[1].distance(END)-42000)<1e-6);
  assert.ok(loopRoute.distance(MID)>MID);
  for(const route of [...mainRoutes,loopRoute])for(let k=-200;k<=END;k+=37){
    assert.ok(Math.abs(route.chainage(route.distance(k))-k)<1e-6);
  }
  assert.ok(Math.hypot(loopRoute.at(MID).x-mainRoutes[1].at(MID).x,loopRoute.at(MID).z-mainRoutes[1].at(MID).z)>9);
});
test('all three advertised arrivals and passes match actual simulation seconds under both plans',()=>{
  for(const plan of ['main','loop'])for(const speeds of [[54,105,135],[30,145,165],[85,60,75],[85,145,75]]){
    const sim=new Dispatch(plan,speeds,true);
    assertForecast(sim,sim.forecast());
  }
});
test('local clears the turnout before either pass, holds and rejoins behind both tails',()=>{
  const sim=new Dispatch();
  while(!sim.complete){
    sim.tick();const [local,...express]=sim.trains;
    for(const t of express){
      if(t.pass===sim.time){
        assert.ok(local.k-services[0].length>=IN_LOOP);
        assert.equal(local.depB,null);
      }
    }
    if(local.depB!==null&&sim.time===local.depB+1){
      assert.ok(local.depB>=local.arrB+DWELL);
      express.forEach((t,i)=>assert.ok(t.k-services[i+1].length>=MERGE+GAP));
    }
  }
  assert.ok(sim.trains[1].pass<sim.trains[2].pass);
});
test('network comparison prices the local hold as well as both express gains',()=>{
  const run=new Session();
  assert.ok(run.saving(0)<0);
  assert.ok(run.saving(1)>0&&run.saving(2)>0);
  const reverse=new Session('main');
  assert.deepEqual(services.map((_,i)=>run.saving(i)),services.map((_,i)=>reverse.saving(i)));
});
test('speed edits and temporary restrictions recalculate both remaining timetables',()=>{
  const run=new Session();
  for(let i=0;i<420;i++)run.tick();
  const first=run.eta[0].b;
  run.speed(0,75);assert.ok(run.eta[0].b<first);
  run.speed(0,35);assert.ok(run.eta[0].b>first);
  const before=run.eta[1].c;run.restrict(true);assert.ok(run.eta[1].c>before);
  for(let i=0;i<1050;i++)run.tick();
  run.speed(2,150);run.restrict(false);
  assertForecast(run.live,run.eta);assertForecast(run.other,run.otherEta);
});
test('following trains retain clearance on the shared line, including a live slowdown',()=>{
  for(const plan of ['loop','main']){
    const run=new Dispatch(plan);
    while(!run.complete){
      if(run.time===1550)run.setSpeed(1,60);
      run.tick();
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){
        const a=run.trains[i],b=run.trains[j];
        if(a.k<=900||a.k>=END-1000||b.k<=a.k||run.separated(i,j)||i===j)continue;
        assert.ok(b.k-services[j].length-a.k>=GAP-.06);
      }
    }
  }
});
