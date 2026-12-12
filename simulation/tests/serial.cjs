// node --test tests/serial.cjs – USB-Protokoll mit simulierten Browser-Streams
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.resolve(__dirname, '../src/serial.js'), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));

function fixture() {
  let time = 0, timer, controller;
  const writes = [], results = [], settings = [], closed = [];
  const port = {
    async open(options) { settings.push(options.baudRate); },
    readable: new ReadableStream({ start(c) { controller = c; } }),
    writable: new WritableStream({ write(bytes) { writes.push(new TextDecoder().decode(bytes)); } }),
    async close() { closed.push(!port.readable.locked && !port.writable.locked); }
  };
  const navigator = { serial: { requestPort: async () => port } };
  const HilLink = vm.runInNewContext(source + '\nHilLink', {
    navigator, TextEncoder, TextDecoder, performance: { now: () => time },
    setInterval(cb) { timer = cb; }, clearInterval() { timer = null; }
  });
  const link = new HilLink(() => {}, r => results.push(JSON.parse(JSON.stringify(r))));
  return {
    navigator, link, results, writes, settings, closed,
    advance(ms) { time += ms; timer?.(); },
    reply(line) { controller.enqueue(new TextEncoder().encode(line)); return tick(); },
    unplug() { controller.error(new Error('unplug')); return tick(); }
  };
}

test('Nur manuelle Portwahl, 115200 Baud, Fragmentierung, Gleichstand, kein Echo und Überlauf', async () => {
  const f = fixture();
  const values = [400, 18, 18, -1, 200];
  f.link.send(values);
  assert.equal(f.writes.length, 0);
  await f.link.toggle();
  assert.deepEqual(f.settings, [115200]);
  assert.equal(f.link.state, 'waiting');
  f.link.seq = 65535;
  f.link.send(values);
  values[0] = 1;
  await tick();
  f.link.send([-1, -1, -1, -1, -1]);
  await tick();
  assert.deepEqual(f.writes, ['S,65535,400,18,18,-1,200\n', 'S,0,-1,-1,-1,-1,-1\n']);
  await f.reply('boot\r\nR,65535,2,');
  assert.equal(f.results.length, 0);
  f.advance(13);
  await f.reply('18\r\nR,0,0,-1\nR,0,0,-1\n');
  assert.equal(f.results.length, 2);
  assert.deepEqual(f.results[0], {
    seq: 65535, id: 2, dist: 18, expectedId: 2, expectedDist: 18, ms: 13,
    match: true, distances: [400, 18, 18, -1, 200]
  });
  assert.equal(f.results[1].match, true);
  assert.equal(f.link.state, 'ready');
  await f.link.toggle();
  assert.deepEqual(f.closed, [true]);
  assert.equal(f.link.state, 'idle');
});

test('Ungültige Frames, Abweichung, Timeout, Wiederanlauf und USB-Abbruch', async () => {
  const f = fixture();
  await f.link.toggle();
  for (const x of [0, -2, 401, 3.2, NaN, '3']) f.link.send([x, 1, 2, 3, 4]);
  f.link.send([1, 2, 3, 4]);
  f.link.send([5, 6, 9, 8, 7]);
  await tick();
  assert.deepEqual(f.writes, ['S,0,5,6,9,8,7\n']);
  await f.reply('R,7,1,5\nR,0,0,5\nR,0,5,-1\nR,0,2,555\n' + 'x'.repeat(100) + 'R,0,1,5\n');
  assert.equal(f.results.length, 0);
  await f.reply('R,0,2,6\n');
  assert.equal(f.results[0].match, false);
  f.link.send([1, 2, 3, 4, 5]);
  f.advance(1600);
  assert.equal(f.link.state, 'waiting');
  await f.reply('R,1,1,1\n');
  assert.equal(f.results.length, 1);
  f.link.send([-1, -1, -1, -1, 400]);
  await f.reply('R,2,5,400\n');
  assert.equal(f.results[1].match, true);
  await f.unplug();
  assert.deepEqual(f.closed, [true]);
  assert.equal(f.link.state, 'error');
});

test('Abbruch der Portauswahl und Browser ohne Web Serial', async () => {
  const f = fixture();
  f.navigator.serial.requestPort = async () => { throw { name: 'NotFoundError' }; };
  await f.link.toggle();
  assert.equal(f.link.state, 'idle');
  delete f.navigator.serial;
  await f.link.toggle();
  assert.equal(f.link.state, 'error');
});
