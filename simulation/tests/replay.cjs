// Feed the 1000 stored sensor frames to the desktop build of the actual sketch.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const app=process.argv[2];
if(!app) throw Error('Bitte Pfad zum kompilierten Testprogramm angeben.');
const csv=fs.readFileSync(path.join(__dirname,'../examples/Vergleich.csv'),'utf8');
const frames=csv.trim().split(/\r?\n/).slice(1).map(l=>l.split(';'));
assert.equal(frames.length,1000);
const input=frames.map((line,i)=>['S',i,...line.slice(5,10)].join(','));
const expected=frames.map((line,i)=>['R',i,...line.slice(10,12)].join(','));
input.push('S,77,0,10,20,30,40','S,78,401,1,1,1,1','S,79,-1,-1,0,1,0','S,80,1,2,3','a'.repeat(90)+'S,81,1,1,1,1,1','S,65535,1,1,30,-1,400');
expected.push('R,65535,1,1');
const output=require('node:child_process').execFileSync(path.resolve(app),[],{encoding:'utf8',input:input.join('\n')+'\n'});
assert.deepEqual(output.trim().split(/\r?\n/),expected);
console.log('1000 Vergleichszyklen, 5 falsche Telegramme und 1 Grenzfall bestanden.');
