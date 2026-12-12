// node --test tests/rig.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = ['serial', 'rig'].map(file =>
  fs.readFileSync(path.resolve(__dirname, '../src/' + file + '.js'), 'utf8')).join('\n');
const tick = () => new Promise(resolve => setImmediate(resolve));
const refs = [
  {v:[-1,-1,-1,-1,-1], ref:{id:0,dist:-1}},
  {v:[90,11,11,86,17], ref:{id:2,dist:11}},
  {v:[400,400,400,400,400], ref:{id:1,dist:400}},
  {v:[-1,-1,-1,-1,1], ref:{id:5,dist:1}}
];
const runs = Array.from({length:5}, (_,i) => ({
  scene:'Szene ' + (i+1),
  samples:Array.from({length:200}, (_,j) => ({time:j/10,...refs[j%4]}))
}));
function fixture() {
  let time = 0, controller;
  const writes = [], live = [], timers = new Set();
  const port = {
    async open() {}, async close() {},
    readable: new ReadableStream({start(c){controller=c;}}),
    writable: new WritableStream({write(bytes){writes.push(new TextDecoder().decode(bytes));}})
  };
  const {HilLink,HilRig} = vm.runInNewContext(source + '\n;({HilLink,HilRig})', {
    navigator:{serial:{requestPort:async()=>port}}, TextEncoder, TextDecoder,
    performance:{now:()=>time}, setInterval(){}, clearInterval(){},
    setTimeout(cb, ms) {
      if (ms === 12) {queueMicrotask(cb);return cb;}
      assert.equal(ms,1500);timers.add(cb);return cb;
    },
    clearTimeout(cb) {timers.delete(cb);}
  });
  const link = new HilLink(()=>{}, r=>live.push(r));
  const rig = new HilRig(link);
  const reply = async line => {time+=7;controller.enqueue(new TextEncoder().encode(line));await tick();};
  return {
    rig,link,writes,live,timers,csv:HilRig.csv,reply,
    async connect(){
      await link.toggle();
      link.send([1,2,3,4,5]);
      await reply('R,0,1,1\n');
      assert.equal(link.state,'ready');
    },
    async timeout(){time+=1500;for(const cb of [...timers])cb();await tick();},
    unplug(){controller.error(new Error('unplug'));}
  };
}
test('Virtueller Volltest und Kurztest mit einem definierten Fehler, ohne Portzugriffe',async()=>{
  const f=fixture();
  let calls=0;
  const all=await f.rig.start(runs,{onFrame:(row,s)=>assert.equal(s.done,++calls)});
  assert.equal(all.done,1000);assert.equal(all.passed,1000);assert.equal(all.mode,'virtual');
  assert.equal(all.status,'completed');assert.equal(all.meanMs,null);assert.equal(all.maxMs,null);
  assert.equal(f.writes.length,0);assert.equal(f.link.session,null);
  const short=await f.rig.start(runs,{short:true,inject:true});
  assert.equal(short.total,100);assert.equal(short.done,100);assert.equal(short.failed,1);
  assert.equal(short.passed,99);assert.equal(short.rows[4].status,'mismatch');
  assert.equal(short.rows[4].injected,true);assert.equal(short.rows[19].time,19);
  assert.equal(short.rows[20].scene,'Szene 2');
  const csv=f.csv(short);
  assert.equal(csv.head.split(';').length,csv.rows[0].length);
  assert.equal(csv.rows[4].at(-2),1);assert.equal(csv.rows[0].at(-1),'');
});
test('Keine USB-Simulation bei fehlendem Board oder falscher Kanalzahl',async()=>{
  const f=fixture();
  const missing=await f.rig.start(runs,{mode:'usb'});
  assert.equal(missing.status,'error');assert.equal(missing.done,0);
  const invalid=await f.rig.start([{samples:[{v:[2,3,4]}]}],{mode:'virtual'});
  assert.equal(invalid.status,'error');assert.equal(f.rig.running,false);
});
test('USB stop-and-wait, Sequenzüberlauf, verspätete Antwort und falscher Kanal',async()=>{
  const f=fixture();await f.connect();f.link.seq=65535;
  const result=f.rig.start([{scene:'USB',samples:runs[0].samples.slice(0,4)}],{mode:'usb',inject:true});
  f.link.send([90,91,92,93,94]);await tick();
  assert.equal(f.writes.length,2);
  assert.equal(f.writes[1],'S,65535,-1,-1,-1,-1,-1\n');
  await f.reply('R,65535,0,-1\n');
  assert.equal(f.writes[2],'S,0,90,11,11,86,17\n');
  await f.timeout();
  await f.reply('R,0,2,11\nR,1,2,400\n');
  await f.reply('R,2,5,1\n');
  const s=await result;
  assert.equal(s.status,'completed');assert.equal(s.inject,false);
  assert.equal(s.done,4);assert.equal(s.passed,2);assert.equal(s.failed,1);assert.equal(s.timeouts,1);
  assert.equal(s.meanMs,7);assert.equal(s.maxMs,7);
  assert.equal(s.rows[1].id,null);assert.equal(s.rows[1].status,'timeout');assert.equal(s.rows[1].ms,null);
  assert.equal(f.csv(s).rows[1].at(-1),'');assert.equal(f.csv(s).rows[0].at(-1),'7,000');
  assert.equal(f.live.length,1);assert.equal(f.timers.size,0);
  f.link.send([1,2,3,4,5]);await f.reply('R,3,1,1\n');assert.equal(f.live.length,2);
  await f.link.toggle();
});
test('Serienabbruch nach drei Zeitüberschreitungen',async()=>{
  const f=fixture();await f.connect();
  const result=f.rig.start(runs,{mode:'usb'});await tick();
  for(let i=0;i<3;i++)await f.timeout();
  const s=await result;assert.equal(s.timeouts,3);assert.equal(s.done,3);
  assert.equal(s.status,'error');assert.equal(s.meanMs,null);assert.equal(f.timers.size,0);
  assert.equal(f.link.state,'waiting');assert.equal(f.rig.running,false);await f.link.toggle();
});
test('Abbruch, doppelter Start und Freigabe für nächsten Lauf',async()=>{
  const f=fixture();await f.connect();
  const pending=f.rig.start(runs,{mode:'usb'});await tick();
  assert.equal((await f.rig.start(runs)).status,'error');
  assert.equal(f.rig.running,true);f.rig.stop();
  assert.equal((await pending).status,'stopped');assert.equal(f.timers.size,0);
  await f.reply('R,1,0,-1\n');assert.equal(f.live.length,1);
  const partial=await f.rig.start(runs,{mode:'virtual',onFrame:(r,s)=>{
    f.link.send([1,2,3,4,5]);if(s.done===3)f.rig.stop();
  }});
  assert.equal(partial.status,'stopped');assert.equal(partial.done,3);assert.equal(f.writes.length,2);
  await f.link.toggle();
});
test('USB-Abzug bricht den Test ab, ohne virtuelle Daten zu erzeugen',async()=>{
  const f=fixture();await f.connect();
  const pending=f.rig.start(runs,{mode:'usb'});await tick();f.unplug();
  const s=await pending;await tick();assert.equal(s.status,'error');assert.equal(s.done,0);
  assert.equal(f.rig.running,false);assert.equal(f.timers.size,0);
  assert.equal(f.link.state,'error');
});
