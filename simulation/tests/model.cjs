const {test}=require('node:test');
const assert=require('node:assert/strict');
const script=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/model.js'),'utf8');
const {sense,defaults,decide,object,scenes,advance,benchmark,makeRays,intersect,blocked,seedNoise}=Function(script+'\n return {sense,defaults,decide,object,scenes,advance,benchmark,makeRays,intersect,blocked,seedNoise}')();
const origin={x:0,y:0,a:0};
test('Geneigte Achsen treffen tiefe Ziele, die horizontal außerhalb liegen',()=>{
  const c={...defaults(),failed:[false,false,false],angles:[-35,0,35],pitches:[0,-22,0]};
  const box=object(0,2.1,.5,.2,'case',.9);
  assert.equal(measure([box])[2],-1);
  const out=measure([box],c);
  assert.equal(out.length,3); assert.ok(out[1]>186 && out[1]<230);
  c.pitches[1]=22; assert.equal(measure([box],c)[1],-1);
});
test('Symmetrische Gewichtung bei drei bis neun Sensoren',()=>{
  for(let n=3;n<=9;n++){
    const c=Array(n).fill(100);
    assert.equal(decide(c,'front').id,Math.ceil(n/2));
    c[0]=51;assert.equal(decide(c,'front').id,n%2?Math.ceil(n/2):1);
    assert.equal(decide(c).id,1);
  }
});
const measure=(objects,cfg=defaults(),p=origin)=>sense(p,objects,cfg).map(r=>r.dist);
test('Bogen, Ausrichtung und 81 normierte Strahlen',()=>{
  assert.deepEqual(sense(origin,[],defaults()).map(s=>s.angle),[-70,-35,0,35,70]);
  const rays=makeRays(15); assert.equal(rays.length,81);
  for(const v of rays) assert.ok(Math.abs(Math.hypot(...v)-1)<1e-8);
});
test('Mittiger Quader · 2 m bis zur Vorderseite minus 14 cm Radius',()=>{
  assert.deepEqual(measure([object(0,2.1,1,.2)]),[-1,-1,186,-1,-1]);
});
test('Entfernung und Kopfrotation',()=>{
  const obs=[object(1.2,0,.4,.4)];
  assert.equal(measure(obs,defaults(),{...origin,a:Math.PI/2})[2],86);
  assert.equal(measure(obs)[2],-1);
});
test('Messgrenzen, nahes Echo zuerst',()=>{
  const far=object(0,4.24,1,.2),close=object(0,.64,1,.2);
  assert.equal(measure([far])[2],400);
  assert.equal(measure([far],{...defaults(),range:399})[2],-1);
  assert.equal(measure([far,close])[2],40);
  assert.equal(measure([object(0,.26,.4,.2)])[2],-1);
});
test('Vertikale Geometrie, niedriger Prüfkörper',()=>{
  assert.equal(measure([object(0,2,1,.2,'case',.58)])[2],-1);
  assert.equal(measure([object(0,2,1,.2,'panel',.2,1.52)])[2],176);
});
test('Schnitt parallel zu Seiten und Ziele hinter dem Sender',()=>{
  const box=[-1,1,1,1,2,2];
  assert.equal(intersect([0,0,1.2],[0,-1,0],box),Infinity);
  assert.equal(intersect([0,0,1.2],[0,1,0],box),1);
});
test('Regeln, Gleichstand, kein gültiges Echo',()=>{
  assert.deepEqual(decide([40,40,52,111,200]),{id:1,dist:40});
  assert.deepEqual(decide([40,40,52,111,200],'front'),{id:3,dist:52});
  assert.deepEqual(decide([-1,401,-1,0,-1]),{id:0,dist:-1});
});
test('Ausfall und Rauschen',()=>{
  const cfg=defaults(),obs=scenes[0].objects();cfg.failed[2]=true;
  assert.equal(decide(measure(obs,cfg)).id,5);
  cfg.error=10;const rng=seedNoise();
  const values=sense(origin,obs,cfg,rng);assert.equal(values[2].dist,-1);
  assert.ok(Math.abs(values[0].dist-303)<=10);
});
test('Kollisionen verhindern Durchlaufen',()=>{
  const p={...origin};for(let i=0;i<60;i++)advance(p,0,.1,scenes[0].objects());
  assert.ok(p.y<1.6&&p.y>1.3);
});
test('Vergleich reproduzierbar, fünf kollisionsfreie Strecken',()=>{
  const runs=benchmark(defaults());assert.deepEqual(runs,benchmark(defaults()));
  assert.deepEqual(runs.map(s=>s.samples.length),[200,200,200,200,200]);
  for(let i=0;i<runs.length;i++)for(const r of runs[i].samples){
    const obs=scenes[i].objects();
    for(const o of obs)if(o.slide)o.x=o.x0+o.slide*Math.sin(r.time*1.04);
    assert.ok(!blocked(r.pose.x,r.pose.y,obs));
  }
  assert.equal(runs[4].empty,200);
  assert.equal(runs[0].different,79);
});
test('Fünf Sensoren abgeschaltet',()=>{
  const cfg=defaults();cfg.failed.fill(true);
  for(const row of benchmark(cfg)){assert.equal(row.empty,200);assert.equal(row.different,0)}
});
