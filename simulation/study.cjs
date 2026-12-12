// Run the same design study as the browser and export all eight scenarios.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const read = name => fs.readFileSync(path.join(__dirname, 'src', name+'.js'), 'utf8');
const {Study, optimizeLayout} = Function(read('optimizer')+'\n'+read('architectures')+
  '\nreturn {Study,optimizeLayout}')();
module.exports = {Study, optimizeLayout};

if (require.main === module) {
  const csv = path.join(__dirname,'examples','Sensorvergleich.csv');
  const flag=process.argv[2];
  if (flag && flag!=='--check') throw Error('node study.cjs [--check]');
  const runs=Study.sweep();
  const standard=runs.find(s=>s.mode==='rays' && s.selected.id==='grayDark');
  const {head,rows}=Study.csv(runs);
  const buffer='\ufeff'+head+'\r\n'+rows.map(row=>row.join(';')).join('\r\n');
  if (flag==='--check') {
    const normalize=s=>s.replace(/\r\n/g,'\n');
    assert.ok(normalize(buffer)===normalize(fs.readFileSync(csv,'utf8')),
      'Die Berechnung weicht von examples/Sensorvergleich.csv ab.');
  } else {
    fs.mkdirSync(path.dirname(csv),{recursive:true});
    fs.writeFileSync(csv,buffer);
  }
  console.table(standard.rows.map(r=>({
    Aufbau:r.name, Treffer:r.count, Gesamt:r.coverage.toFixed(2), Vorn:r.front.toFixed(2),
    Nah:r.near.toFixed(2), Fern:r.far.toFixed(2), Ausfall:r.worst.toFixed(2)
  })));
  console.log(rows.length+' Zeilen '+(flag?'geprüft':'geschrieben')+' · examples/Sensorvergleich.csv');
}
