const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const script=fs.readFileSync(path.join(__dirname,'../src/optimizer.js'),'utf8');
const {optimizeLayout,coverageAt}=Function(script+'\nreturn {optimizeLayout,coverageAt};')();

test('Kugelziel berührt Kegelrand trotz außerhalb liegendem Mittelpunkt',()=>{
  const c={angles:[0],pitches:[0]};
  assert.equal(coverageAt(0,0,2,c),1);
  assert.equal(coverageAt(9,0,2,c),1);
  assert.equal(coverageAt(11,0,2,c),0);
  assert.equal(coverageAt(0,12,2,c),0);
  assert.equal(coverageAt(180,0,2,c),0);
});
test('Radius, Reichweite, Höhenwinkel und Überdeckung',()=>{
  const c={angles:[-35,0,35],pitches:[0,-17,0]};
  assert.equal(coverageAt(-35,0,4.24,c),1);
  assert.equal(coverageAt(-35,0,4.241,c),0);
  assert.equal(coverageAt(0,-17,1.7,c),1);
  assert.equal(coverageAt(0,17,1.7,c),0);
  assert.equal(coverageAt(35,0,1.7,c,{range:100}),0);
  assert.equal(coverageAt(0,0,2,{angles:[-10,0,10]},{aperture:25}),3);
});
test('Reproduzierbare isolierte Worker-Funktion, nachvollziehbarer Fortschritt',()=>{
  const worker=Function('return ('+optimizeLayout.toString()+')')();
  const progress=[],r=worker({},p=>progress.push(p));
  assert.deepEqual(r,optimizeLayout({count:5,profile:'balanced',seed:79,range:400,aperture:15}));
  assert.equal(progress[0],0);
  assert.equal(progress.at(-1),100);
  assert.ok(progress.every((n,i)=>i===0||n>progress[i-1]));
  assert.equal(r.history.length,r.generations+1);
  assert.equal(r.history.at(-1),r.best.train);
  assert.ok(r.history.every((s,i)=>i===0||s>=r.history[i-1]));
  assert.equal(r.testCount,12000);
  assert.equal(r.trainCount,4320);
  assert.equal(r.baseline.test.toFixed(2),'33.02');
  assert.equal(r.best.test.toFixed(2),'37.68');
});
test('Geometrische Bedingungen gelten auch bei gerader Sensorzahl und Randwerten',()=>{
  for (let count=3;count<=9;count++){
    const r=optimizeLayout({count,seed:123+count,aperture:count%2?4:50,range:count%2?50:400});
    const {angles,pitches}=r.best;
    assert.ok(angles.every((a,i)=>Math.abs(a)<=90&&(!i||a-angles[i-1]>=15)));
    if(count%2)assert.ok(Math.abs(angles[Math.floor(count/2)])<=10);
    assert.ok(pitches.every(p=>Math.abs(p)<=25));
    assert.equal(angles.length,count);assert.equal(pitches.length,count);
    assert.ok(r.best.train>=r.baseline.train);
  }
});
test('Gewichtete Optimierungsziele und schlechtester Einzelausfall',()=>{
  for(const profile of ['balanced','front','robust']){
    const r=optimizeLayout({profile});
    for (const x of [r.baseline,r.best]){
      assert.equal(x.worst,Math.min(...x.byFailure));
      assert.equal(x.byFailure[x.lost-1],x.worst);
      assert.equal(x.coverage,100*x.covered/r.testCount);
      assert.equal(x.front,100*x.frontCovered/x.frontCount);
      assert.equal(x.test, profile==='front'?100*(x.covered+3*x.frontCovered)/(r.testCount+3*x.frontCount)
        :profile==='robust'?(x.coverage+4*x.worst)/5:x.coverage);
    }
  }
});
test('Unabhängige Winkelberechnung bestätigt alle 12.000 Testfälle und Ausfallwerte',()=>{
  const r=optimizeLayout({count:6,profile:'robust',aperture:32,range:215,seed:95});
  const c=r.best;
  // Regenerate ONLY the independent test sample, never the training sample.
  let state=(r.seed^0xa283119c)>>>0;
  function draw(){
    state=(state+0x6d2b79f5)>>>0;
    let a=Math.imul(state^(state>>>15),state|1);
    a^=a+Math.imul(a^(a>>>7),a|61);
    return ((a^(a>>>14))>>>0)/4294967296;
  }
  const single=c.angles.map((a,i)=>({angles:[a],pitches:[c.pitches[i]]}));
  const lost=single.map(()=>0);
  let covered=0,frontCovered=0;
  for(let h=0;h<100;h++)for(let v=0;v<20;v++)for(let b=0;b<6;b++){
    const a=-75+150*(h+draw())/100,e=-22+32*(v+draw())/20,d=.4+(2.15-.4)*(b+draw())/6;
    const hits=single.map(s=>coverageAt(a,e,d,s,r));
    if(hits.includes(1)){
      covered++;if(Math.abs(a)<=25)frontCovered++;
      if(hits.indexOf(1)===hits.lastIndexOf(1))lost[hits.indexOf(1)]++;
    }
  }
  assert.equal(covered,c.covered);assert.equal(frontCovered,c.frontCovered);
  assert.deepEqual(lost.map(n=>100*(covered-n)/12000),c.byFailure);
});
test('Fehlerhafte Nutzereingaben werden abgewiesen',()=>{
  for(const opts of [{count:2},{count:10},{pitches:[1,2,3]},{range:0},{profile:'x'},
      {angles:[20,0,-20]},{angles:[-95,0,45]},{aperture:55},{seed:2.5}])
    assert.throws(()=>optimizeLayout(opts),RangeError);
});
test('Gespiegelter Höhenbereich und veränderte Suchverteilung',()=>{
  const a=optimizeLayout({elevationMin:-22}),b=optimizeLayout({elevationMin:-16}),c=optimizeLayout({elevationMin:-10});
  assert.notDeepEqual(a.best.pitches,b.best.pitches);
  assert.ok(c.best.pitches.reduce((x,y)=>x+y)>0);
  assert.throws(()=>optimizeLayout({elevationMin:-100}),RangeError);
});
test('Fester Mittelsensor reproduziert die dokumentierten Referenzläufe',()=>{
  const cases=[
    // Sensoren, Profil, Treffer gesamt, Treffer vorn, Resttreffer bei einem Ausfall
    [3,'balanced',2691,1012,1776],
    [5,'balanced',4475,1111,3563],
    [7,'robust',5945,2153,5100],
    [9,'balanced',7220,2374,6463]
  ];
  for (const [count,profile,all,front,worst] of cases){
    const r=optimizeLayout({count,profile,lockCenter:true});
    const i=(count-1)/2;
    assert.equal(r.lockCenter,true);
    assert.equal(r.best.angles[i],0);
    assert.equal(r.best.pitches[i],0);
    assert.equal(r.best.covered,all);
    assert.equal(r.best.frontCovered,front);
    assert.equal(r.best.frontCount,4009);
    assert.equal(r.best.worst,100*worst/r.testCount);
    for (const d of [1,2,3,4]) assert.ok(coverageAt(0,0,d,r.best,r)>0);
  }
});
test('Der feste Mittelsensor verändert weder Live-Winkel noch die Vergleichsbasis',()=>{
  for(const [az,tilt] of [[-4,-11],[0,-11],[-4,0]]){
    const angles=Object.freeze([-61,-33,az,33,60]);
    const pitches=Object.freeze([-12,-12,tilt,-13,-5]);
    const r=optimizeLayout({angles,pitches,lockCenter:true});
    assert.deepEqual(r.baseline.angles,angles);
    assert.deepEqual(r.baseline.pitches,pitches);
    assert.equal(r.best.angles[2],0);
    assert.equal(r.best.pitches[2],0);
    assert.ok(r.best.angles.every((a,i)=>!i || a-r.best.angles[i-1]>=15));
  }
});
test('Mittelstellung ist optional und nur bei ungerader Sensorzahl verfügbar',()=>{
  const normal=optimizeLayout();
  assert.equal(normal.lockCenter,false);
  assert.deepEqual(normal,optimizeLayout({lockCenter:false}));
  for(const count of [4,6,8])assert.throws(()=>optimizeLayout({count,lockCenter:true}),RangeError);
  assert.throws(()=>optimizeLayout({angles:[-70,-35,35,70],lockCenter:true}),RangeError);
  for(const lockCenter of ['false',1,null])assert.throws(()=>optimizeLayout({lockCenter}),TypeError);
});
