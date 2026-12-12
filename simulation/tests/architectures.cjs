// Regression fixtures are synthetic. None of these tests require a helmet.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Study,optimizeLayout}=require('../study.cjs');
const study=Study.evaluate();

test('common independent sample, angular and radial denominators',()=>{
  assert.deepEqual([study.total,study.front,study.near,study.far],[12000,3992,3644,3314]);
  assert.deepEqual(study.rows.map(r=>r.count),[3957,5970,7205,4515,2758,4515]);
  assert.equal(study.rows.find(r=>r.id==='tof3').far,0);
  assert.notDeepEqual(Study.targets(2027)[0],Study.targets(2026)[0]);
  assert.throws(()=>Study.evaluate({mode:'points'}),RangeError);
});

test('both frozen layouts can be reconstructed without the evaluation sample',()=>{
  for(const [count,profile] of [[7,'robust'],[9,'balanced']]){
    const {angles,pitches}=optimizeLayout({count,profile,lockCenter:true,seed:79}).best;
    assert.deepEqual({angles,pitches},Study.variants.find(v=>v.id==='us'+count).us);
  }
});

test('one distance module failure removes only its exclusive hits',()=>{
  for(const r of study.rows){
    assert.equal(r.losses.length,r.tof.length+(r.us?.angles.length||0));
    assert.equal(r.count,r.overlap+r.losses.reduce((a,b)=>a+b,0));
    assert.ok(r.worst>=0 && r.worst<=r.coverage);
    assert.equal(r.worst,(r.count-r.losses[r.failedModule-1])*100/study.total);
  }
});

test('zone rays are contained by the continuous square field',()=>{
  for(const t of Study.targets(23,-10)){
    for(const yaw of [-45,0,45]){
      if(Study.tofHit(t,yaw,3.1,'rays')) assert.ok(Study.tofHit(t,yaw,3.1,'field'));
    }
  }
  const front={az:0,el:0,d:1.34};
  assert.ok(Study.tofHit(front,0,1.10,'field'));
  assert.ok(!Study.tofHit({...front,d:1.341},0,1.10,'field'));
  assert.ok(!Study.tofHit(front,90,3.10,'field'));
});

test('monotonic range, no ToF effect on ultrasound-only designs',()=>{
  const short=Study.evaluate({profile:'grayLight'});
  const long=Study.evaluate({profile:'whiteDark'});
  const close=Study.evaluate({usRange:100});
  for(const [i,r] of study.rows.entries()){
    assert.ok(short.rows[i].count<=r.count && r.count<=long.rows[i].count);
    assert.ok(close.rows[i].count<=r.count);
    if(!r.tof.length)assert.equal(short.rows[i].count,long.rows[i].count);
    if(!r.us)assert.equal(close.rows[i].count,r.count);
  }
});

test('camera projection changes visibility only, with no extra depth hits',()=>{
  const camera=study.rows.find(r=>r.camera);
  const lowRes=Study.evaluate({width:320,minPixels:32}).rows.find(r=>r.camera);
  assert.equal(camera.count,study.rows.find(r=>r.id==='fusion').count);
  assert.ok(lowRes.visible<camera.visible);
  assert.equal(lowRes.count,camera.count);
  assert.ok(camera.joint<=camera.visible && camera.joint<=camera.count);
  assert.equal(camera.joint,1476);
});

test('export includes every model, profile and design exactly once',()=>{
  const {head,rows}=Study.csv(Study.sweep({minElevation:-16,usRange:200}));
  assert.equal(rows.length,48);
  assert.equal(new Set(rows.map(r=>[r[3],r[5],r[7]].join('/'))).size,48);
  assert.ok(rows.every(r=>r.length===head.split(';').length && r[2]===-16 && r[6]===200));
});
